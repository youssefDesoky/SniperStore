import {jsxs as _jsxs, jsx as _jsx} from "react/jsx-runtime"; function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }import { useMemo, useState } from 'react';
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
import { Checkbox } from '@/components/ui/checkbox';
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

import { Plus, Pencil, Trash2, ShoppingCart, Package, FolderPlus, Tag } from '@/components/icons';

const emptyForm = {
  name: '',
  category: '',
  purchasePrice: '',
  additionalCosts: '',
  sellingPrice: '',
  stock: '',
  hasSizes: false,
  sizes: [
    { name: '', sellingPrice: '', purchasePrice: '', additionalCosts: '' },
    { name: '', sellingPrice: '', purchasePrice: '', additionalCosts: '' },
  ] ,
};

export default function MenuPage() {
  const { data: items } = useCollection('menuItems');
  const { data: categoryDocs } = useCollection('menuCategories', 'name', 'asc');
  const { shift, isOpen } = useShift();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [saleItem, setSaleItem] = useState(null);
  const [saleSize, setSaleSize] = useState(null);
  const [saleQty, setSaleQty] = useState(1);
  const [filter, setFilter] = useState('All');

  const [catDialogOpen, setCatDialogOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  const [confirmCat, setConfirmCat] = useState(null);
  const [confirmItem, setConfirmItem] = useState(null);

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

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      name: item.name,
      category: item.category,
      purchasePrice: String(item.purchasePrice),
      additionalCosts: String(item.additionalCosts),
      sellingPrice: String(item.sellingPrice),
      stock: String(item.stock),
      hasSizes: _nullishCoalesce(item.hasSizes, () => ( false)),
      sizes: _optionalChain([item, 'access', _2 => _2.sizes, 'optionalAccess', _3 => _3.length])
        ? item.sizes.map((s) => ({
            name: s.name,
            sellingPrice: String(s.sellingPrice),
            purchasePrice: String(s.purchasePrice),
            additionalCosts: String(s.additionalCosts),
          }))
        : [
            { name: '', sellingPrice: '', purchasePrice: '', additionalCosts: '' },
            { name: '', sellingPrice: '', purchasePrice: '', additionalCosts: '' },
          ],
    });
    setFormOpen(true);
  };

  const save = async () => {
    if (!db || !form.name.trim()) return;
    const sizes = form.hasSizes
      ? form.sizes
          .filter((s) => s.name.trim())
          .map((s) => ({
            name: s.name.trim(),
            sellingPrice: Number(s.sellingPrice) || 0,
            purchasePrice: Number(s.purchasePrice) || 0,
            additionalCosts: Number(s.additionalCosts) || 0,
          }))
      : [];
    const payload = {
      name: form.name.trim(),
      category: form.category.trim() || 'General',
      purchasePrice: Number(form.purchasePrice) || 0,
      additionalCosts: Number(form.additionalCosts) || 0,
      sellingPrice: Number(form.sellingPrice) || 0,
      stock: Math.max(0, Math.floor(Number(form.stock) || 0)),
      hasSizes: form.hasSizes,
      sizes,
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

  const removeCategory = async (cat) => {
    if (!db) return;
    setConfirmCat(cat);
  };

  const confirmRemoveCategory = async () => {
    if (!db || !confirmCat) return;
    await deleteDoc(doc(db, 'menuCategories', confirmCat.id));
    setConfirmCat(null);
  };

  const remove = async (item) => {
    if (!db) return;
    setConfirmItem(item);
  };

  const confirmRemoveItem = async () => {
    if (!db || !confirmItem) return;
    await deleteDoc(doc(db, 'menuItems', confirmItem.id));
    setConfirmItem(null);
  };

  /** Resolve the selling price / cost for a given item + optional size. */
  const resolvePricing = (
    item,
    sizeName,
  ) => {
    if (sizeName && item.hasSizes) {
      const size = item.sizes.find((s) => s.name === sizeName);
      if (size) return size;
    }
    return {
      name: item.name,
      sellingPrice: item.sellingPrice,
      purchasePrice: item.purchasePrice,
      additionalCosts: item.additionalCosts,
    };
  };

  /** Immediate checkout without a device — at selling price. */
  const directSale = async () => {
    if (!db || !saleItem || !shift) return;
    const qty = Math.max(1, Math.min(saleQty, saleItem.stock));
    const pricing = resolvePricing(saleItem, saleSize);
    await runTransaction(db, async (tx) => {
      const ref = doc(db, 'menuItems', saleItem.id);
      const snap = await tx.get(ref);
      const current = (_nullishCoalesce(_optionalChain([snap, 'access', _4 => _4.data, 'call', _5 => _5(), 'optionalAccess', _6 => _6.stock]), () => ( 0))) ;
      if (current < qty) throw new Error('Not enough stock.');
      tx.update(ref, { stock: current - qty });
      tx.set(doc(collection(db, 'sales')), {
        itemId: saleItem.id,
        name: saleItem.name,
        sizeName: saleSize,
        qty,
        sellingPrice: pricing.sellingPrice,
        purchasePrice: pricing.purchasePrice,
        additionalCosts: pricing.additionalCosts,
        shiftId: shift.id,
        soldAt: Date.now(),
        returned: false,
      });
    });
    setSaleItem(null);
    setSaleSize(null);
    setSaleQty(1);
  };

  /** Sell at cost — no profit, price = purchasePrice + additionalCosts. */
  const directSaleAtCost = async () => {
    if (!db || !saleItem || !shift) return;
    const qty = Math.max(1, Math.min(saleQty, saleItem.stock));
    const pricing = resolvePricing(saleItem, saleSize);
    const costPrice = pricing.purchasePrice + pricing.additionalCosts;
    await runTransaction(db, async (tx) => {
      const ref = doc(db, 'menuItems', saleItem.id);
      const snap = await tx.get(ref);
      const current = (_nullishCoalesce(_optionalChain([snap, 'access', _7 => _7.data, 'call', _8 => _8(), 'optionalAccess', _9 => _9.stock]), () => ( 0))) ;
      if (current < qty) throw new Error('Not enough stock.');
      tx.update(ref, { stock: current - qty });
      tx.set(doc(collection(db, 'sales')), {
        itemId: saleItem.id,
        name: saleItem.name,
        sizeName: saleSize,
        qty,
        sellingPrice: costPrice,
        purchasePrice: pricing.purchasePrice,
        additionalCosts: pricing.additionalCosts,
        shiftId: shift.id,
        soldAt: Date.now(),
        returned: false,
      });
    });
    setSaleItem(null);
    setSaleSize(null);
    setSaleQty(1);
  };

  const updateSize = (
    index,
    field,
    value,
  ) => {
    const sizes = [...form.sizes];
    sizes[index] = { ...sizes[index], [field]: value };
    setForm({ ...form, sizes });
  };

  const addSize = () => {
    setForm({
      ...form,
      sizes: [
        ...form.sizes,
        { name: '', sellingPrice: '', purchasePrice: '', additionalCosts: '' },
      ],
    });
  };

  const removeSize = (index) => {
    setForm({ ...form, sizes: form.sizes.filter((_, i) => i !== index) });
  };

  /** The effective sale price for the selected item + size. */
  const salePricing = saleItem
    ? resolvePricing(saleItem, saleSize)
    : null;
  const saleCostPrice = salePricing
    ? salePricing.purchasePrice + salePricing.additionalCosts
    : 0;

  return (
    _jsxs('div', { children: [
      _jsx(PageHeader, {
        title: "Menu",
        subtitle: "Inventory & direct sales"   ,
        action: 
          _jsxs('div', { className: "flex gap-2" , children: [
            _jsxs(Button, { size: "sm", variant: "outline", onClick: () => setCatDialogOpen(true), children: [
              _jsx(FolderPlus, { className: "mr-1 h-4 w-4"  ,} ), " Category"
            ]})
            , _jsxs(Button, { size: "sm", onClick: openAdd, children: [
              _jsx(Plus, { className: "mr-1 h-4 w-4"  ,} ), " Add item"
            ]})
          ]})
        ,}
      )

      /* Category filter */
      , categories.length > 0 && (
        _jsx('div', { className: "mb-4 flex gap-2 overflow-x-auto pb-1"    , children: 
          ['All', ...categories].map((c) => (
            _jsx('button', {

              onClick: () => setFilter(c),
              className: `whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === c
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`,
 children: 
              c
            }, c)
          ))
        })
      )

      , !isOpen && (
        _jsx('p', { className: "mb-3 rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-500"      , children: "No active shift — check in from the Profile tab to enable sales."

        })
      )

      /* Item list */
      , _jsxs('div', { className: "space-y-2", children: [
        visible.map((item) => (
          _jsx('div', {

            className: "rounded-xl border border-border bg-card p-3"    ,
 children: 
            _jsxs('div', { className: "flex items-start justify-between gap-2"   , children: [
              _jsxs('div', { className: "min-w-0", children: [
                _jsx('p', { className: "truncate font-medium" , children: item.name})
                , item.hasSizes && item.sizes.length > 0 ? (
                  _jsx('div', { className: "mt-1 flex flex-wrap gap-1"   , children: 
                    item.sizes.map((s) => (
                      _jsxs('span', {

                        className: "inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px]"       ,
 children: [
                        s.name, ": " , fmtMoney(s.sellingPrice)
                      ]}, s.name)
                    ))
                  })
                ) : (
                  _jsxs('p', { className: "text-xs text-muted-foreground" , children: [
                    item.category, " · Sell "   , fmtMoney(item.sellingPrice), " · Cost"  , ' '
                    , fmtMoney(item.purchasePrice + item.additionalCosts)
                  ]})
                )
                , item.hasSizes && (
                  _jsxs('p', { className: "text-xs text-muted-foreground" , children: [
                    item.category, " · Cost base:"   , ' '
                    , fmtMoney(item.purchasePrice + item.additionalCosts)
                  ]})
                )
                , _jsxs('p', {
                  className: `mt-1 inline-flex items-center gap-1 text-xs ${
                    item.stock > 0 ? 'text-muted-foreground' : 'text-destructive'
                  }`,
 children: [
                  _jsx(Package, { className: "h-3 w-3" ,} )
                  , item.stock > 0 ? `${item.stock} in stock` : 'Out of stock'
                ]})
              ]})
              , _jsxs('div', { className: "flex shrink-0 flex-col items-end gap-1.5"    , children: [
                _jsxs('div', { className: "flex gap-1" , children: [
                  _jsxs(Button, {
                    size: "sm",
                    variant: "default",
                    disabled: !isOpen || item.stock === 0,
                    onClick: () => {
                      setSaleItem(item);
                      setSaleSize(null);
                      setSaleQty(1);
                    },
 children: [
                    _jsx(ShoppingCart, { className: "mr-1 h-3.5 w-3.5"  ,} ), " Sale"
                  ]})
                  , _jsxs(Button, {
                    size: "sm",
                    variant: "outline",
                    disabled: !isOpen || item.stock === 0,
                    onClick: () => {
                      setSaleItem(item);
                      setSaleSize(null);
                      setSaleQty(1);
                    },
                    title: "Sell at cost (no profit)"    ,
 children: [
                    _jsx(Tag, { className: "mr-1 h-3.5 w-3.5"  ,} ), " Cost"
                  ]})
                ]})
                , _jsxs('div', { className: "flex gap-1" , children: [
                  _jsx(Button, {
                    size: "icon",
                    variant: "ghost",
                    className: "h-7 w-7" ,
                    onClick: () => openEdit(item),
 children: 
                    _jsx(Pencil, { className: "h-3.5 w-3.5" ,} )
                  })
                  , _jsx(Button, {
                    size: "icon",
                    variant: "ghost",
                    className: "h-7 w-7 text-destructive"  ,
                    onClick: () => remove(item),
 children: 
                    _jsx(Trash2, { className: "h-3.5 w-3.5" ,} )
                  })
                ]})
              ]})
            ]})
          }, item.id)
        ))
        , visible.length === 0 && (
          _jsx('p', { className: "py-10 text-center text-sm text-muted-foreground"   , children: "No items yet. Tap \"Add item\" to stock your inventory."

          })
        )
      ]})

      /* Add / edit dialog */
      , _jsx(Dialog, { open: formOpen, onOpenChange: setFormOpen, children: 
        _jsxs(DialogContent, { className: "max-w-sm max-h-[85dvh] overflow-y-auto"  , children: [
          _jsx(DialogHeader, { children: 
            _jsx(DialogTitle, { children: editing ? 'Edit item' : 'Add item'})
          })
          , _jsxs('div', { className: "space-y-3", children: [
            _jsxs('div', { className: "space-y-1", children: [
              _jsx(Label, { children: "Name"})
              , _jsx(Input, {
                value: form.name,
                onChange: (e) => setForm({ ...form, name: e.target.value }),
                placeholder: "Pepsi, Chips, Controller rental…"   ,}
              )
            ]})
            , _jsxs('div', { className: "space-y-1", children: [
              _jsx(Label, { children: "Category"})
              , _jsxs(Select, {
                value: form.category,
                onValueChange: (v) => setForm({ ...form, category: v }),
 children: [
                _jsx(SelectTrigger, { className: "w-full", children: 
                  _jsx(SelectValue, { placeholder: "Select a category"  ,} )
                })
                , _jsx(SelectContent, { children: 
                  categories.length === 0 ? (
                    _jsx(SelectItem, { value: "__none", disabled: true, children: "No categories yet"

                    })
                  ) : (
                    categories.map((c) => (
                      _jsx(SelectItem, { value: c, children: 
                        c
                      }, c)
                    ))
                  )
                })
              ]})
            ]})

            , !form.hasSizes && (
              _jsxs('div', { className: "grid grid-cols-2 gap-3"  , children: [
                _jsxs('div', { className: "space-y-1", children: [
                  _jsx(Label, { children: "Purchase price" })
                  , _jsx(Input, {
                    type: "number",
                    min: "0",
                    step: "0.01",
                    value: form.purchasePrice,
                    onChange: (e) =>
                      setForm({ ...form, purchasePrice: e.target.value })
                    ,}
                  )
                ]})
                , _jsxs('div', { className: "space-y-1", children: [
                  _jsx(Label, { children: "Additional costs" })
                  , _jsx(Input, {
                    type: "number",
                    min: "0",
                    step: "0.01",
                    value: form.additionalCosts,
                    onChange: (e) =>
                      setForm({ ...form, additionalCosts: e.target.value })
                    ,}
                  )
                ]})
                , _jsxs('div', { className: "space-y-1", children: [
                  _jsx(Label, { children: "Selling price" })
                  , _jsx(Input, {
                    type: "number",
                    min: "0",
                    step: "0.01",
                    value: form.sellingPrice,
                    onChange: (e) =>
                      setForm({ ...form, sellingPrice: e.target.value })
                    ,}
                  )
                ]})
                , _jsxs('div', { className: "space-y-1", children: [
                  _jsx(Label, { children: "Stock quantity" })
                  , _jsx(Input, {
                    type: "number",
                    min: "0",
                    step: "1",
                    value: form.stock,
                    onChange: (e) => setForm({ ...form, stock: e.target.value }),}
                  )
                ]})
              ]})
            )

            , form.hasSizes && (
              _jsxs('div', { className: "space-y-1", children: [
                _jsx(Label, { children: "Stock quantity" })
                , _jsx(Input, {
                  type: "number",
                  min: "0",
                  step: "1",
                  value: form.stock,
                  onChange: (e) => setForm({ ...form, stock: e.target.value }),}
                )
              ]})
            )

            , _jsxs('label', { className: "flex items-center gap-2 text-sm"   , children: [
              _jsx(Checkbox, {
                checked: form.hasSizes,
                onCheckedChange: (v) => setForm({ ...form, hasSizes: v === true }),}
              ), "This item has sizes"

            ]})

            , form.hasSizes && (
              _jsxs('div', { className: "space-y-2", children: [
                _jsx(Label, { className: "text-xs text-muted-foreground" , children: "Sizes"})
                , form.sizes.map((size, i) => (
                  _jsxs('div', { className: "rounded-lg border border-border p-2.5 space-y-2"    , children: [
                    _jsxs('div', { className: "flex items-center gap-2"  , children: [
                      _jsx(Input, {
                        value: size.name,
                        onChange: (e) => updateSize(i, 'name', e.target.value),
                        placeholder: "Size name (e.g. Small, Large)"    ,
                        className: "flex-1",}
                      )
                      , form.sizes.length > 2 && (
                        _jsx(Button, {
                          size: "icon",
                          variant: "ghost",
                          className: "h-7 w-7 shrink-0 text-destructive"   ,
                          onClick: () => removeSize(i),
 children: 
                          _jsx(Trash2, { className: "h-3.5 w-3.5" ,} )
                        })
                      )
                    ]})
                    , _jsxs('div', { className: "grid grid-cols-3 gap-2"  , children: [
                      _jsxs('div', { className: "space-y-1", children: [
                        _jsx(Label, { className: "text-[11px]", children: "Buy price" })
                        , _jsx(Input, {
                          type: "number",
                          min: "0",
                          step: "0.01",
                          value: size.purchasePrice,
                          onChange: (e) =>
                            updateSize(i, 'purchasePrice', e.target.value)
                          ,}
                        )
                      ]})
                      , _jsxs('div', { className: "space-y-1", children: [
                        _jsx(Label, { className: "text-[11px]", children: "Extra cost" })
                        , _jsx(Input, {
                          type: "number",
                          min: "0",
                          step: "0.01",
                          value: size.additionalCosts,
                          onChange: (e) =>
                            updateSize(i, 'additionalCosts', e.target.value)
                          ,}
                        )
                      ]})
                      , _jsxs('div', { className: "space-y-1", children: [
                        _jsx(Label, { className: "text-[11px]", children: "Sell price" })
                        , _jsx(Input, {
                          type: "number",
                          min: "0",
                          step: "0.01",
                          value: size.sellingPrice,
                          onChange: (e) =>
                            updateSize(i, 'sellingPrice', e.target.value)
                          ,}
                        )
                      ]})
                    ]})
                  ]}, i)
                ))
                , _jsxs(Button, {
                  size: "sm",
                  variant: "outline",
                  className: "w-full",
                  onClick: addSize,
 children: [
                  _jsx(Plus, { className: "mr-1 h-3.5 w-3.5"  ,} ), " Add size"
                ]})
              ]})
            )
          ]})
          , _jsx(DialogFooter, { children: 
            _jsx(Button, { onClick: save, className: "w-full", children: 
              editing ? 'Save changes' : 'Add to menu'
            })
          })
        ]})
      })

      /* Direct sale dialog */
      , _jsx(Dialog, { open: !!saleItem, onOpenChange: () => { setSaleItem(null); setSaleSize(null); }, children: 
        _jsxs(DialogContent, { className: "max-w-xs", children: [
          _jsx(DialogHeader, { children: 
            _jsxs(DialogTitle, { children: ["Direct Sale — "   , _optionalChain([saleItem, 'optionalAccess', _10 => _10.name])]})
          })
          , _jsxs('div', { className: "space-y-3", children: [
            _optionalChain([saleItem, 'optionalAccess', _11 => _11.hasSizes]) && saleItem.sizes.length > 0 && (
              _jsxs('div', { className: "space-y-1.5", children: [
                _jsx(Label, { children: "Choose size" })
                , _jsx('div', { className: "grid grid-cols-2 gap-2"  , children: 
                  saleItem.sizes.map((s) => (
                    _jsxs('button', {

                      type: "button",
                      onClick: () => setSaleSize(s.name),
                      className: `rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                        saleSize === s.name
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-foreground hover:bg-muted'
                      }`,
 children: [
                      s.name, " — "  , fmtMoney(s.sellingPrice)
                    ]}, s.name)
                  ))
                })
              ]})
            )
            , _jsxs('div', { className: "flex items-center justify-center gap-4 py-2"    , children: [
              _jsx(Button, {
                variant: "outline",
                size: "icon",
                onClick: () => setSaleQty(Math.max(1, saleQty - 1)),
 children: "−"

              })
              , _jsx('span', { className: "w-10 text-center text-2xl font-bold"   , children: 
                saleQty
              })
              , _jsx(Button, {
                variant: "outline",
                size: "icon",
                onClick: () =>
                  setSaleQty(Math.min(_nullishCoalesce(_optionalChain([saleItem, 'optionalAccess', _12 => _12.stock]), () => ( 1)), saleQty + 1))
                ,
 children: "+"

              })
            ]})
            , _jsxs('div', { className: "space-y-1.5", children: [
              _jsxs('p', { className: "text-center text-sm text-muted-foreground"  , children: ["Sell price:"
                 , ' '
                , _jsx('b', { className: "text-foreground", children: 
                  fmtMoney((_nullishCoalesce(_optionalChain([salePricing, 'optionalAccess', _13 => _13.sellingPrice]), () => ( 0))) * saleQty)
                })
              ]})
              , _jsxs('p', { className: "text-center text-sm text-muted-foreground"  , children: ["At cost:"
                 , ' '
                , _jsx('b', { className: "text-foreground", children: 
                  fmtMoney(saleCostPrice * saleQty)
                })
              ]})
            ]})
          ]})
          , _jsxs(DialogFooter, { className: "flex flex-col gap-2"  , children: [
            _jsxs(Button, { onClick: directSale, className: "w-full", children: ["Sell at price — "
                  , fmtMoney((_nullishCoalesce(_optionalChain([salePricing, 'optionalAccess', _14 => _14.sellingPrice]), () => ( 0))) * saleQty)
            ]})
            , _jsxs(Button, {
              onClick: directSaleAtCost,
              variant: "outline",
              className: "w-full",
 children: ["Sell at cost — "
                  , fmtMoney(saleCostPrice * saleQty)
            ]})
          ]})
        ]})
      })

      /* Add category dialog */
      , _jsx(Dialog, { open: catDialogOpen, onOpenChange: setCatDialogOpen, children: 
        _jsxs(DialogContent, { className: "max-w-sm", children: [
          _jsx(DialogHeader, { children: 
            _jsx(DialogTitle, { children: "Add Category" })
          })
          , _jsxs('div', { className: "space-y-3", children: [
            _jsxs('div', { className: "space-y-1", children: [
              _jsx(Label, { children: "Category name" })
              , _jsx(Input, {
                value: newCatName,
                onChange: (e) => setNewCatName(e.target.value),
                placeholder: "Drinks, Snacks, Accessories…"  ,
                onKeyDown: (e) => {
                  if (e.key === 'Enter') saveCategory();
                },}
              )
            ]})
            , categories.length > 0 && (
              _jsxs('div', { className: "space-y-1", children: [
                _jsx(Label, { className: "text-xs text-muted-foreground" , children: "Existing categories" })
                , _jsx('div', { className: "flex flex-wrap gap-1.5"  , children: 
                  categoryDocs.map((cat) => (
                    _jsxs('span', {

                      className: "inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs"       ,
 children: [
                      cat.name
                      , _jsx('button', {
                        type: "button",
                        onClick: () => removeCategory(cat),
                        className: "ml-0.5 text-muted-foreground hover:text-destructive"  ,
 children: "×"

                      })
                    ]}, cat.id)
                  ))
                })
              ]})
            )
          ]})
          , _jsx(DialogFooter, { children: 
            _jsx(Button, { onClick: saveCategory, className: "w-full", disabled: !newCatName.trim(), children: "Add category"

            })
          })
        ]})
      })

      , _jsxs(ConfirmDialog, {
        isOpen: !!confirmCat,
        variant: "error",
        title: "Delete Category" ,
        confirmText: "Delete",
        cancelText: "Cancel",
        onClose: () => setConfirmCat(null),
        onConfirm: confirmRemoveCategory,
 children: ["Are you sure you want to delete category "
                , _jsx('strong', { children: _optionalChain([confirmCat, 'optionalAccess', _15 => _15.name])}), "?"
      ]})

      , _jsxs(ConfirmDialog, {
        isOpen: !!confirmItem,
        variant: "error",
        title: "Delete Item" ,
        confirmText: "Delete",
        cancelText: "Cancel",
        onClose: () => setConfirmItem(null),
        onConfirm: confirmRemoveItem,
 children: ["Are you sure you want to delete "
               , _jsx('strong', { children: _optionalChain([confirmItem, 'optionalAccess', _16 => _16.name])}), " from the menu?"
      ]})
    ]})
  );
}
