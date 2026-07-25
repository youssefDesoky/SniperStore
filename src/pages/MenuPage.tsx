import { useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  runTransaction,
  updateDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useCollection } from '@/hooks/useCollection';
import { useShift } from '@/hooks/useShift';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { fmtMoney } from '@/lib/format';
import type { MenuItem, MenuCategory } from '@/types';
import { Plus, Pencil, Trash2, ShoppingCart, Package, FolderPlus } from '@/components/icons';

const emptyForm = {
  name: '',
  category: '',
  purchasePrice: '',
  additionalCosts: '',
  sellingPrice: '',
  stock: '',
};

export default function MenuPage() {
  const { data: items } = useCollection<MenuItem>('menuItems');
  const { data: categoryDocs } = useCollection<MenuCategory>('menuCategories', 'name', 'asc');
  const { shift, isOpen } = useShift();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [form, setForm] = useState(emptyForm);

  const [saleItem, setSaleItem] = useState<MenuItem | null>(null);
  const [saleQty, setSaleQty] = useState(1);
  const [filter, setFilter] = useState('All');

  const [catDialogOpen, setCatDialogOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  const [confirmCat, setConfirmCat] = useState<MenuCategory | null>(null);
  const [confirmItem, setConfirmItem] = useState<MenuItem | null>(null);

  const categories = useMemo(
    () => categoryDocs.map((c) => c.name),
    [categoryDocs],
  );

  const visible =
    filter === 'All' ? items : items.filter((i) => i.category === filter);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (item: MenuItem) => {
    setEditing(item);
    setForm({
      name: item.name,
      category: item.category,
      purchasePrice: String(item.purchasePrice),
      additionalCosts: String(item.additionalCosts),
      sellingPrice: String(item.sellingPrice),
      stock: String(item.stock),
    });
    setFormOpen(true);
  };

  const save = async () => {
    if (!db || !form.name.trim()) return;
    const payload = {
      name: form.name.trim(),
      // Categories are free-text: typing a new name creates the category.
      category: form.category.trim() || 'General',
      purchasePrice: Number(form.purchasePrice) || 0,
      additionalCosts: Number(form.additionalCosts) || 0,
      sellingPrice: Number(form.sellingPrice) || 0,
      stock: Math.max(0, Math.floor(Number(form.stock) || 0)),
    };
    if (editing) {
      await updateDoc(doc(db, 'menuItems', editing.id), payload);
    } else {
      await addDoc(collection(db, 'menuItems'), {
        ...payload,
        createdAt: Date.now(),
      });
    }
    setFormOpen(false);
  };

  const saveCategory = async () => {
    if (!db || !newCatName.trim()) return;
    const name = newCatName.trim();
    if (categories.includes(name)) {
      setNewCatName('');
      setCatDialogOpen(false);
      return;
    }
    await addDoc(collection(db, 'menuCategories'), {
      name,
      createdAt: Date.now(),
    });
    setNewCatName('');
    setCatDialogOpen(false);
  };

  const removeCategory = async (cat: MenuCategory) => {
    if (!db) return;
    setConfirmCat(cat);
  };

  const confirmRemoveCategory = async () => {
    if (!db || !confirmCat) return;
    await deleteDoc(doc(db, 'menuCategories', confirmCat.id));
    setConfirmCat(null);
  };

  const remove = async (item: MenuItem) => {
    if (!db) return;
    setConfirmItem(item);
  };

  const confirmRemoveItem = async () => {
    if (!db || !confirmItem) return;
    await deleteDoc(doc(db, 'menuItems', confirmItem.id));
    setConfirmItem(null);
  };

  /** Immediate checkout without a device — one transaction logs the sale and decrements stock. */
  const directSale = async () => {
    if (!db || !saleItem || !shift) return;
    const qty = Math.max(1, Math.min(saleQty, saleItem.stock));
    await runTransaction(db, async (tx) => {
      const ref = doc(db!, 'menuItems', saleItem.id);
      const snap = await tx.get(ref);
      const current = (snap.data()?.stock ?? 0) as number;
      if (current < qty) throw new Error('Not enough stock.');
      tx.update(ref, { stock: current - qty });
      tx.set(doc(collection(db!, 'sales')), {
        itemId: saleItem.id,
        name: saleItem.name,
        qty,
        sellingPrice: saleItem.sellingPrice,
        purchasePrice: saleItem.purchasePrice,
        additionalCosts: saleItem.additionalCosts,
        shiftId: shift.id,
        soldAt: Date.now(),
      });
    });
    setSaleItem(null);
    setSaleQty(1);
  };

  return (
    <div>
      <PageHeader
        title="Menu"
        subtitle="Inventory & direct sales"
        action={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setCatDialogOpen(true)}>
              <FolderPlus className="mr-1 h-4 w-4" /> Category
            </Button>
            <Button size="sm" onClick={openAdd}>
              <Plus className="mr-1 h-4 w-4" /> Add item
            </Button>
          </div>
        }
      />

      {/* Category filter */}
      {categories.length > 0 && (
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {['All', ...categories].map((c) => (
            <button
              key={c}
              onClick={() => setFilter(c)}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === c
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {!isOpen && (
        <p className="mb-3 rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-500">
          No active shift — check in from the Profile tab to enable sales.
        </p>
      )}

      {/* Item list */}
      <div className="space-y-2">
        {visible.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-border bg-card p-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-medium">{item.name}</p>
                <p className="text-xs text-muted-foreground">
                  {item.category} · Sell {fmtMoney(item.sellingPrice)} · Cost{' '}
                  {fmtMoney(item.purchasePrice + item.additionalCosts)}
                </p>
                <p
                  className={`mt-1 inline-flex items-center gap-1 text-xs ${
                    item.stock > 0 ? 'text-muted-foreground' : 'text-destructive'
                  }`}
                >
                  <Package className="h-3 w-3" />
                  {item.stock > 0 ? `${item.stock} in stock` : 'Out of stock'}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <Button
                  size="sm"
                  variant="default"
                  disabled={!isOpen || item.stock === 0}
                  onClick={() => {
                    setSaleItem(item);
                    setSaleQty(1);
                  }}
                >
                  <ShoppingCart className="mr-1 h-3.5 w-3.5" /> Direct Sale
                </Button>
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
          </div>
        ))}
        {visible.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No items yet. Tap "Add item" to stock your inventory.
          </p>
        )}
      </div>

      {/* Add / edit dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit item' : 'Add item'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Pepsi, Chips, Controller rental…"
              />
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
                  {categories.length === 0 ? (
                    <SelectItem value="__none" disabled>
                      No categories yet
                    </SelectItem>
                  ) : (
                    categories.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Purchase price</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.purchasePrice}
                  onChange={(e) =>
                    setForm({ ...form, purchasePrice: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Additional costs</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.additionalCosts}
                  onChange={(e) =>
                    setForm({ ...form, additionalCosts: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Selling price</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.sellingPrice}
                  onChange={(e) =>
                    setForm({ ...form, sellingPrice: e.target.value })
                  }
                />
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
            </div>
          </div>
          <DialogFooter>
            <Button onClick={save} className="w-full">
              {editing ? 'Save changes' : 'Add to menu'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Direct sale dialog */}
      <Dialog open={!!saleItem} onOpenChange={() => setSaleItem(null)}>
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle>Direct Sale — {saleItem?.name}</DialogTitle>
          </DialogHeader>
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
              onClick={() =>
                setSaleQty(Math.min(saleItem?.stock ?? 1, saleQty + 1))
              }
            >
              +
            </Button>
          </div>
          <p className="text-center text-sm text-muted-foreground">
            Total:{' '}
            <b className="text-foreground">
              {fmtMoney((saleItem?.sellingPrice ?? 0) * saleQty)}
            </b>
          </p>
          <DialogFooter>
            <Button onClick={directSale} className="w-full">
              Confirm sale
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Add category dialog */}
      <Dialog open={catDialogOpen} onOpenChange={setCatDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Category</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Category name</Label>
              <Input
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Drinks, Snacks, Accessories…"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveCategory();
                }}
              />
            </div>
            {categories.length > 0 && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Existing categories</Label>
                <div className="flex flex-wrap gap-1.5">
                  {categoryDocs.map((cat) => (
                    <span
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
                    </span>
                  ))}
                </div>
              </div>
            )}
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
        variant="error"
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
        variant="error"
        title="Delete Item"
        confirmText="Delete"
        cancelText="Cancel"
        onClose={() => setConfirmItem(null)}
        onConfirm={confirmRemoveItem}
      >
        Are you sure you want to delete <strong>{confirmItem?.name}</strong> from the menu?
      </ConfirmDialog>
    </div>
  );
}
