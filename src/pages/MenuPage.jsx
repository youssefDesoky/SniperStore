import { useMemo, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  runTransaction,
  updateDoc
} from "firebase/firestore";
import { db } from "@/config/firebase";
import useCollection from "@/hooks/useCollection";
import useShift from "@/hooks/useShift";
import PageHeader from "@/components/PageHeader";
import MenuPageSkeleton from "@/components/skeletons/MenuPageSkeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { fmtMoney, dateId } from "@/utils/format";
import { Plus, Pencil, Trash2, ShoppingCart, Package, FolderPlus, Tag, RotateCcw } from "@/components/icons";
const emptyForm = {
  name: "",
  category: "",
  purchasePrice: "",
  additionalCosts: "",
  sellingPrice: "",
  stock: "",
  hasSizes: false,
  sizes: [
    { name: "", sellingPrice: "", purchasePrice: "", additionalCosts: "", stock: "" },
    { name: "", sellingPrice: "", purchasePrice: "", additionalCosts: "", stock: "" }
  ]
};
const availableStock = (item, sizeName) => {
  if (item?.hasSizes && sizeName) {
    const size = item.sizes.find((s) => s.name === sizeName);
    if (size) return size.stock !== undefined ? size.stock : (item.stock ?? 0);
    return 0;
  }
  return item?.stock ?? 0;
};
const totalItemStock = (item) => {
  if (!item) return 0;
  if (item.hasSizes && item.sizes?.length) {
    return item.sizes.reduce((acc, s) => acc + availableStock(item, s.name), 0);
  }
  return item.stock ?? 0;
};
const stockUpdateFor = (docData, hasSizes, sizeName, qty, isReturn) => {
  const delta = isReturn ? qty : -qty;
  if (hasSizes && sizeName) {
    const sizes = (docData.sizes ?? []).map((s) => ({ ...s }));
    const idx = sizes.findIndex((s) => s.name === sizeName);
    const avail = idx >= 0 ? (sizes[idx].stock !== undefined ? sizes[idx].stock : (docData.stock ?? 0)) : 0;
    if (!isReturn && avail < qty) throw new Error("Not enough stock.");
    if (idx >= 0) sizes[idx] = { ...sizes[idx], stock: Math.max(0, avail + delta) };
    const total = sizes.reduce((acc, s) => acc + (s.stock ?? 0), 0);
    return { sizes, stock: total };
  }
  const avail = docData.stock ?? 0;
  if (!isReturn && avail < qty) throw new Error("Not enough stock.");
  return { stock: Math.max(0, avail + delta) };
};
export default function MenuPage() {
  const { data: items, loading: itemsLoading } = useCollection("menuItems");
  const { data: categoryDocs } = useCollection("menuCategories", "name", "asc");
  const { isOpen, loading, shifts } = useShift();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [itemErrors, setItemErrors] = useState({});
  const [saleItem, setSaleItem] = useState(null);
  const [saleSize, setSaleSize] = useState(null);
  const [saleQty, setSaleQty] = useState(1);
  const [returnItem, setReturnItem] = useState(null);
  const [returnSize, setReturnSize] = useState(null);
  const [returnQty, setReturnQty] = useState(1);
  const [filter, setFilter] = useState("All");
  const [catDialogOpen, setCatDialogOpen] = useState(false);
  const [catErrors, setCatErrors] = useState({});
  const [newCatName, setNewCatName] = useState("");
  const [confirmCat, setConfirmCat] = useState(null);
  const [confirmItem, setConfirmItem] = useState(null);
  const categories = useMemo(
    () => categoryDocs.map((c) => c.name),
    [categoryDocs]
  );
  const visible = filter === "All" ? items : items.filter((i) => i.category === filter);
  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setItemErrors({});
    setFormOpen(true);
  };
  const openEdit = (item) => {
    setEditing(item);
    setForm({
      name: item.name,
      category: item.category,
      purchasePrice: String(item.purchasePrice),
      additionalCosts: String(item.additionalCosts),
      sellingPrice: String(item.sellingPrice),
      stock: String(item.stock),
      hasSizes: item.hasSizes ?? false,
      sizes: item.sizes?.length ? item.sizes.map((s) => ({
        name: s.name,
        sellingPrice: String(s.sellingPrice),
        purchasePrice: String(s.purchasePrice),
        additionalCosts: String(s.additionalCosts),
        stock: String(s.stock ?? item.stock ?? "")
      })) : [
        { name: "", sellingPrice: "", purchasePrice: "", additionalCosts: "", stock: "" },
        { name: "", sellingPrice: "", purchasePrice: "", additionalCosts: "", stock: "" }
      ]
    });
    setFormOpen(true);
  };
  const save = async () => {
    const errs = {};
    if (!form.name.trim()) errs.name = "Item name is required";
    if (form.hasSizes) {
      const namedSizes = form.sizes.filter((s) => s.name.trim());
      if (namedSizes.length === 0) errs.sizes = "At least one size is required";
    } else {
      if (form.sellingPrice === "" || Number(form.sellingPrice) < 0) errs.sellingPrice = "Selling price is required";
    }
    setItemErrors(errs);
    if (Object.keys(errs).length > 0) return;
    if (!db) return;
    const sizes = form.hasSizes ? form.sizes.filter((s) => s.name.trim()).map((s) => ({
      name: s.name.trim(),
      sellingPrice: Number(s.sellingPrice) || 0,
      purchasePrice: Number(s.purchasePrice) || 0,
      additionalCosts: Number(s.additionalCosts) || 0,
      stock: Math.max(0, Math.floor(Number(s.stock) || 0))
    })) : [];
    const totalSizeStock = sizes.reduce((acc, s) => acc + s.stock, 0);
    const payload = {
      name: form.name.trim(),
      category: form.category.trim() || "General",
      purchasePrice: Number(form.purchasePrice) || 0,
      additionalCosts: Number(form.additionalCosts) || 0,
      sellingPrice: Number(form.sellingPrice) || 0,
      stock: form.hasSizes ? totalSizeStock : Math.max(0, Math.floor(Number(form.stock) || 0)),
      hasSizes: form.hasSizes,
      sizes
    };
    if (editing) {
      await updateDoc(doc(db, "menuItems", editing.id), payload);
    } else {
      await addDoc(collection(db, "menuItems"), {
        ...payload,
        createdAt: Date.now()
      });
    }
    setFormOpen(false);
  };
  const saveCategory = async () => {
    const errs = {};
    if (!newCatName.trim()) errs.name = "Category name is required";
    setCatErrors(errs);
    if (Object.keys(errs).length > 0) return;
    if (!db) return;
    const name = newCatName.trim();
    if (categories.includes(name)) {
      toast.info(`"${name}" already exists`);
      setNewCatName("");
      return;
    }
    try {
      await addDoc(collection(db, "menuCategories"), {
        name,
        createdAt: Date.now()
      });
      toast.success(`Category "${name}" added`);
      setNewCatName("");
    } catch (e) {
      console.error("[MenuPage] Failed to add category:", e);
      toast.error(`Could not add category: ${e.message || "Unknown error"}`);
    }
  };
  const removeCategory = async (cat) => {
    if (!db) return;
    setConfirmCat(cat);
  };
  const confirmRemoveCategory = async () => {
    if (!db || !confirmCat) return;
    try {
      await deleteDoc(doc(db, "menuCategories", confirmCat.id));
    } catch (e) {
      console.error("[MenuPage] Failed to delete category:", e);
      toast.error(`Could not delete category: ${e.message || "Unknown error"}`);
    } finally {
      setConfirmCat(null);
    }
  };
  const remove = async (item) => {
    if (!db) return;
    setConfirmItem(item);
  };
  const confirmRemoveItem = async () => {
    if (!db || !confirmItem) return;
    try {
      await deleteDoc(doc(db, "menuItems", confirmItem.id));
    } catch (e) {
      console.error("[MenuPage] Failed to delete item:", e);
      toast.error(`Could not delete item: ${e.message || "Unknown error"}`);
    } finally {
      setConfirmItem(null);
    }
  };
  const resolvePricing = (item, sizeName) => {
    if (sizeName && item.hasSizes) {
      const size = item.sizes.find((s) => s.name === sizeName);
      if (size) return size;
    }
    return {
      name: item.name,
      sellingPrice: item.sellingPrice,
      purchasePrice: item.purchasePrice,
      additionalCosts: item.additionalCosts
    };
  };
  const directSale = async () => {
    if (!db || !saleItem || !isOpen) return;
    if (saleItem.hasSizes && !saleSize) {
      toast.error("Choose a size first");
      return;
    }
    const qty = Math.max(1, Math.min(saleQty, availableStock(saleItem, saleSize) || 1));
    const pricing = resolvePricing(saleItem, saleSize);
    try {
      await runTransaction(db, async (tx) => {
        const ref = doc(db, "menuItems", saleItem.id);
        const snap = await tx.get(ref);
        tx.update(ref, stockUpdateFor(snap.data() ?? {}, saleItem.hasSizes, saleSize, qty, false));
        tx.set(doc(collection(db, "sales")), {
          itemId: saleItem.id,
          name: saleItem.name,
          sizeName: saleSize,
          qty,
          sellingPrice: pricing.sellingPrice,
          purchasePrice: pricing.purchasePrice,
          additionalCosts: pricing.additionalCosts,
          shiftId: dateId(),
          soldAt: Date.now(),
          returned: false
        });
      });
    } catch (e) {
      console.error("[MenuPage] Sale failed:", e);
      toast.error(e.message || "Sale failed");
      return;
    }
    setSaleItem(null);
    setSaleSize(null);
    setSaleQty(1);
  };
  const directSaleAtCost = async () => {
    if (!db || !saleItem || !isOpen) return;
    if (saleItem.hasSizes && !saleSize) {
      toast.error("Choose a size first");
      return;
    }
    const qty = Math.max(1, Math.min(saleQty, availableStock(saleItem, saleSize) || 1));
    const pricing = resolvePricing(saleItem, saleSize);
    const costPrice = pricing.purchasePrice + pricing.additionalCosts;
    try {
      await runTransaction(db, async (tx) => {
        const ref = doc(db, "menuItems", saleItem.id);
        const snap = await tx.get(ref);
        tx.update(ref, stockUpdateFor(snap.data() ?? {}, saleItem.hasSizes, saleSize, qty, false));
        tx.set(doc(collection(db, "sales")), {
          itemId: saleItem.id,
          name: saleItem.name,
          sizeName: saleSize,
          qty,
          sellingPrice: costPrice,
          purchasePrice: pricing.purchasePrice,
          additionalCosts: pricing.additionalCosts,
          shiftId: dateId(),
          soldAt: Date.now(),
          returned: false
        });
      });
    } catch (e) {
      console.error("[MenuPage] Sale failed:", e);
      toast.error(e.message || "Sale failed");
      return;
    }
    setSaleItem(null);
    setSaleSize(null);
    setSaleQty(1);
  };
  const returnAtSale = async () => {
    if (!db || !returnItem || !isOpen) return;
    if (returnItem.hasSizes && !returnSize) {
      toast.error("Choose a size first");
      return;
    }
    const pricing = resolvePricing(returnItem, returnSize);
    await runTransaction(db, async (tx) => {
      const ref = doc(db, "menuItems", returnItem.id);
      const snap = await tx.get(ref);
      tx.update(ref, stockUpdateFor(snap.data() ?? {}, returnItem.hasSizes, returnSize, returnQty, true));
      tx.set(doc(collection(db, "sales")), {
        itemId: returnItem.id,
        name: returnItem.name,
        sizeName: returnSize,
        qty: returnQty,
        sellingPrice: pricing.sellingPrice,
        purchasePrice: pricing.purchasePrice,
        additionalCosts: pricing.additionalCosts,
        shiftId: dateId(),
        soldAt: Date.now(),
        returned: true,
        returnType: "sale"
      });
    });
    setReturnItem(null);
    setReturnSize(null);
    setReturnQty(1);
  };
  const returnAtCost = async () => {
    if (!db || !returnItem || !isOpen) return;
    if (returnItem.hasSizes && !returnSize) {
      toast.error("Choose a size first");
      return;
    }
    const pricing = resolvePricing(returnItem, returnSize);
    const costPrice = pricing.purchasePrice + pricing.additionalCosts;
    await runTransaction(db, async (tx) => {
      const ref = doc(db, "menuItems", returnItem.id);
      const snap = await tx.get(ref);
      tx.update(ref, stockUpdateFor(snap.data() ?? {}, returnItem.hasSizes, returnSize, returnQty, true));
      tx.set(doc(collection(db, "sales")), {
        itemId: returnItem.id,
        name: returnItem.name,
        sizeName: returnSize,
        qty: returnQty,
        sellingPrice: costPrice,
        purchasePrice: pricing.purchasePrice,
        additionalCosts: pricing.additionalCosts,
        shiftId: dateId(),
        soldAt: Date.now(),
        returned: true,
        returnType: "cost"
      });
    });
    setReturnItem(null);
    setReturnSize(null);
    setReturnQty(1);
  };
  const updateSize = (index, field, value) => {
    const sizes = [...form.sizes];
    sizes[index] = { ...sizes[index], [field]: value };
    setForm({ ...form, sizes });
  };
  const addSize = () => {
    setForm({
      ...form,
      sizes: [
        ...form.sizes,
        { name: "", sellingPrice: "", purchasePrice: "", additionalCosts: "", stock: "" }
      ]
    });
  };
  const removeSize = (index) => {
    setForm({ ...form, sizes: form.sizes.filter((_, i) => i !== index) });
  };
  const salePricing = saleItem ? resolvePricing(saleItem, saleSize) : null;
  const saleCostPrice = salePricing ? salePricing.purchasePrice + salePricing.additionalCosts : 0;
  const returnPricing = returnItem ? resolvePricing(returnItem, returnSize) : null;
  const returnCostPrice = returnPricing ? returnPricing.purchasePrice + returnPricing.additionalCosts : 0;
  if (itemsLoading) return <MenuPageSkeleton />;
  return <div>
      <PageHeader
    title="Menu"
    subtitle="Inventory & direct sales"
    action={<div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setCatDialogOpen(true)}>
              <FolderPlus className="mr-1 h-4 w-4" /> Category
            </Button>
            <Button size="sm" onClick={openAdd}>
              <Plus className="mr-1 h-4 w-4" /> Add item
            </Button>
          </div>}
  />

      {
    /* Category filter */
  }
      {categories.length > 0 && <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {["All", ...categories].map((c) => <button
    key={c}
    onClick={() => setFilter(c)}
    className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${filter === c ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
  >
              {c}
            </button>)}
        </div>}

      {!loading && !isOpen && <p className="mb-3 rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-500">
          {!isOpen && shifts.some((s) => s.checkOut === null)
            ? `${shifts.find((s) => s.checkOut === null)?.employeeName} is currently checked in.`
            : "No active shift. Check in from the Profile tab to enable sales."}
        </p>}

      {
    /* Item list */
  }
      <div className="space-y-2">
        {visible.map((item) => <div
    key={item.id}
    className="rounded-xl border border-border bg-card p-3"
  >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-medium">{item.name}</p>
                {item.hasSizes && item.sizes.length > 0 ? <div className="mt-1 flex flex-wrap gap-1">
                    {item.sizes.map((s) => <span
    key={s.name}
    className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px]"
  >
                    {s.name}: {fmtMoney(s.sellingPrice)} · {availableStock(item, s.name)} left
                  </span>)}
                  </div> : <p className="text-xs text-muted-foreground">
                    {item.category} · Sell {fmtMoney(item.sellingPrice)} · Cost{" "}
                    {fmtMoney(item.purchasePrice + item.additionalCosts)}
                  </p>}
                {item.hasSizes && <p className="text-xs text-muted-foreground">
                    {item.category} · Cost base:{" "}
                    {fmtMoney(item.purchasePrice + item.additionalCosts)}
                  </p>}
                <p
    className={`mt-1 inline-flex items-center gap-1 text-xs ${totalItemStock(item) > 0 ? "text-muted-foreground" : "text-destructive"}`}
  >
                  <Package className="h-3 w-3" />
                  {totalItemStock(item) > 0 ? `${totalItemStock(item)} in stock` : "Out of stock"}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <div className="flex gap-1">
                  <Button
    size="sm"
    variant="default"
    disabled={!isOpen || totalItemStock(item) === 0}
    onClick={() => {
      setSaleItem(item);
      setSaleSize(null);
      setSaleQty(1);
    }}
  >
                    <ShoppingCart className="mr-1 h-3.5 w-3.5" /> Sell
                  </Button>
                  <Button
    size="sm"
    variant="outline"
    disabled={!isOpen}
    onClick={() => {
      setReturnItem(item);
      setReturnSize(null);
      setReturnQty(1);
    }}
  >
                    <RotateCcw className="mr-1 h-3.5 w-3.5" /> Return
                  </Button>
                </div>
                <div className="flex gap-1">
                  <Button
    size="icon"
    variant="ghost"
    className="h-7 w-7"
    onClick={() => openEdit(item)}
  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
    size="icon"
    variant="ghost"
    className="h-7 w-7 text-destructive"
    onClick={() => remove(item)}
  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          </div>)}
        {visible.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">
            No items yet. Tap "Add item" to stock your inventory.
          </p>}
      </div>

      {
    /* Add / edit dialog */
  }
      <Dialog open={formOpen} onOpenChange={(open) => {
        setFormOpen(open);
        if (!open) setItemErrors({});
      }}>
        <DialogContent className="max-w-sm max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit item" : "Add item"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Name</Label>
              <Input
    value={form.name}
    onChange={(e) => {
      setForm({ ...form, name: e.target.value });
      if (itemErrors.name) setItemErrors({ ...itemErrors, name: "" });
    }}
    placeholder="Pepsi, Chips, Controller rental…"
  />
              {itemErrors.name && <p className="text-xs text-destructive">{itemErrors.name}</p>}
            </div>
            <div className="space-y-1">
              <Label>Category</Label>
              <Select
    value={form.category}
    onValueChange={(v) => setForm({ ...form, category: v })}
  >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.length === 0 ? <SelectItem value="__none" disabled>
                      No categories yet
                    </SelectItem> : categories.map((c) => <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {!form.hasSizes && <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Purchase price</Label>
                  <Input
    type="number"
    min="0"
    step="0.01"
    value={form.purchasePrice}
    onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
  />
                </div>
                <div className="space-y-1">
                  <Label>Additional costs</Label>
                  <Input
    type="number"
    min="0"
    step="0.01"
    value={form.additionalCosts}
    onChange={(e) => setForm({ ...form, additionalCosts: e.target.value })}
  />
                </div>
                <div className="space-y-1">
                  <Label>Selling price</Label>
                  <Input
    type="number"
    min="0"
    step="0.01"
    value={form.sellingPrice}
    onChange={(e) => {
      setForm({ ...form, sellingPrice: e.target.value });
      if (itemErrors.sellingPrice) setItemErrors({ ...itemErrors, sellingPrice: "" });
    }}
  />
                  {itemErrors.sellingPrice && <p className="text-xs text-destructive">{itemErrors.sellingPrice}</p>}
                </div>
                <div className="space-y-1">
                  <Label>Stock quantity</Label>
                  <Input
    type="number"
    min="0"
    step="1"
    value={form.stock}
    onChange={(e) => setForm({ ...form, stock: e.target.value })}
  />
                </div>
              </div>}

            <label className="flex items-center gap-2 text-sm">
              <Checkbox
    checked={form.hasSizes}
    onCheckedChange={(v) => setForm({ ...form, hasSizes: v === true })}
  />
              This item has sizes
            </label>

            {form.hasSizes && <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Sizes</Label>
                {itemErrors.sizes && <p className="text-xs text-destructive">{itemErrors.sizes}</p>}
                {form.sizes.map((size, i) => <div key={i} className="rounded-lg border border-border p-2.5 space-y-2">
                    <div className="flex items-center gap-2">
                      <Input
    value={size.name}
    onChange={(e) => updateSize(i, "name", e.target.value)}
    placeholder="Size name (e.g. Small, Large)"
    className="flex-1"
  />
                      {form.sizes.length > 2 && <Button
    size="icon"
    variant="ghost"
    className="h-7 w-7 shrink-0 text-destructive"
    onClick={() => removeSize(i)}
  >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-[11px]">Buy price</Label>
                        <Input
    type="number"
    min="0"
    step="0.01"
    value={size.purchasePrice}
    onChange={(e) => updateSize(i, "purchasePrice", e.target.value)}
  />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px]">Extra cost</Label>
                        <Input
    type="number"
    min="0"
    step="0.01"
    value={size.additionalCosts}
    onChange={(e) => updateSize(i, "additionalCosts", e.target.value)}
  />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px]">Sell price</Label>
                        <Input
    type="number"
    min="0"
    step="0.01"
    value={size.sellingPrice}
    onChange={(e) => updateSize(i, "sellingPrice", e.target.value)}
  />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px]">Stock</Label>
                        <Input
    type="number"
    min="0"
    step="1"
    value={size.stock}
    onChange={(e) => updateSize(i, "stock", e.target.value)}
  />
                      </div>
                    </div>
                  </div>)}
                <Button
    size="sm"
    variant="outline"
    className="w-full"
    onClick={addSize}
  >
                  <Plus className="mr-1 h-3.5 w-3.5" /> Add size
                </Button>
              </div>}
          </div>
          <DialogFooter>
            <Button onClick={save} className="w-full">
              {editing ? "Save changes" : "Add to menu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {
    /* Direct sale dialog */
  }
      <Dialog open={!!saleItem} onOpenChange={() => {
    setSaleItem(null);
    setSaleSize(null);
  }}>
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle>Direct Sale: {saleItem?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {saleItem?.hasSizes && saleItem.sizes.length > 0 && <div className="space-y-1.5">
                <Label>Choose size</Label>
                <div className="grid grid-cols-2 gap-2">
                  {saleItem.sizes.map((s) => <button
    key={s.name}
    type="button"
    onClick={() => setSaleSize(s.name)}
    className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${saleSize === s.name ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-muted"}`}
  >
                      {s.name} ({fmtMoney(s.sellingPrice)})
                    </button>)}
                </div>
              </div>}
            <div className="flex items-center justify-center gap-4 py-2">
              <Button
    variant="outline"
    size="icon"
    onClick={() => setSaleQty(Math.max(1, saleQty - 1))}
  >
                −
              </Button>
              <span className="w-10 text-center text-2xl font-bold">
                {saleQty}
              </span>
              <Button
    variant="outline"
    size="icon"
    onClick={() => setSaleQty(Math.min(availableStock(saleItem, saleSize) || 1, saleQty + 1))}
  >
                +
              </Button>
            </div>
            {saleItem?.hasSizes && <p className="text-center text-xs text-muted-foreground">
                <Package className="mr-1 inline h-3 w-3" />
                {availableStock(saleItem, saleSize)} in stock
              </p>}
            <div className="space-y-1.5">
              <p className="text-center text-sm text-muted-foreground">
                Sell price:{" "}
                <b className="text-foreground">
                  {fmtMoney((salePricing?.sellingPrice ?? 0) * saleQty)}
                </b>
              </p>
              <p className="text-center text-sm text-muted-foreground">
                At cost:{" "}
                <b className="text-foreground">
                  {fmtMoney(saleCostPrice * saleQty)}
                </b>
              </p>
            </div>
          </div>
          <DialogFooter className="flex flex-row gap-2">
            <Button onClick={directSale} className="flex-1 text-xs">
              Sell at price
            </Button>
            <Button
    onClick={directSaleAtCost}
    variant="outline"
    className="flex-1 text-xs"
  >
              Sell at cost
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {
    /* Return dialog */
  }
      <Dialog open={!!returnItem} onOpenChange={() => {
    setReturnItem(null);
    setReturnSize(null);
  }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Return: {returnItem?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {returnItem?.hasSizes && returnItem.sizes.length > 0 && <div className="space-y-1.5">
                <Label>Choose size</Label>
                <div className="grid grid-cols-2 gap-2">
                  {returnItem.sizes.map((s) => <button
      key={s.name}
      type="button"
      onClick={() => setReturnSize(s.name)}
      className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${returnSize === s.name ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-muted"}`}
    >
                        {s.name} ({fmtMoney(s.sellingPrice)})
                      </button>)}
                </div>
              </div>}
            <div className="flex items-center justify-center gap-4 py-2">
              <Button
      variant="outline"
      size="icon"
      onClick={() => setReturnQty(Math.max(1, returnQty - 1))}
    >
                  −
                </Button>
              <span className="w-10 text-center text-2xl font-bold">
                {returnQty}
              </span>
              <Button
      variant="outline"
      size="icon"
      onClick={() => setReturnQty(returnQty + 1)}
    >
                  +
                </Button>
            </div>
            <div className="space-y-1.5">
              <p className="text-center text-sm text-muted-foreground">
                Return at sale price:{" "}
                <b className="text-foreground">
                  {fmtMoney((returnPricing?.sellingPrice ?? 0) * returnQty)}
                </b>
              </p>
              <p className="text-center text-sm text-muted-foreground">
                Return at cost:{" "}
                <b className="text-foreground">
                  {fmtMoney(returnCostPrice * returnQty)}
                </b>
              </p>
            </div>
          </div>
          <DialogFooter className="flex flex-row gap-2">
            <Button onClick={returnAtSale} className="flex-1 text-xs">
              Return at sale price
            </Button>
            <Button
      onClick={returnAtCost}
      variant="outline"
      className="flex-1 text-xs"
    >
              Return at cost
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {
    /* Add category dialog */
  }
      <Dialog open={catDialogOpen} onOpenChange={(open) => {
        setCatDialogOpen(open);
        if (!open) setCatErrors({});
      }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Category</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Category name</Label>
              <Input
    value={newCatName}
    onChange={(e) => {
      setNewCatName(e.target.value);
      if (catErrors.name) setCatErrors({ ...catErrors, name: "" });
    }}
    placeholder="Drinks, Snacks, Accessories…"
    onKeyDown={(e) => {
      if (e.key === "Enter") saveCategory();
    }}
  />
              {catErrors.name && <p className="text-xs text-destructive">{catErrors.name}</p>}
            </div>
            {categories.length > 0 && <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Existing categories</Label>
                <div className="flex flex-wrap gap-1.5">
                  {categoryDocs.map((cat) => <span
    key={cat.id}
    className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs"
  >
                      {cat.name}
                      <button
    type="button"
    onClick={() => removeCategory(cat)}
    className="ml-0.5 text-muted-foreground hover:text-destructive"
  >
                        ×
                      </button>
                    </span>)}
                </div>
              </div>}
          </div>
          <DialogFooter>
            <Button onClick={saveCategory} className="w-full" disabled={!newCatName.trim()}>
              Add category
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
    isOpen={!!confirmCat}
    variant="warning"
    title="Delete Category"
    confirmText="Delete"
    cancelText="Cancel"
    onClose={() => setConfirmCat(null)}
    onConfirm={confirmRemoveCategory}
  >
        Are you sure you want to delete category <strong>{confirmCat?.name}</strong>?
      </ConfirmDialog>

      <ConfirmDialog
    isOpen={!!confirmItem}
    variant="warning"
    title="Delete Item"
    confirmText="Delete"
    cancelText="Cancel"
    onClose={() => setConfirmItem(null)}
    onConfirm={confirmRemoveItem}
  >
        Are you sure you want to delete <strong>{confirmItem?.name}</strong> from the menu?
      </ConfirmDialog>
    </div>;
}
