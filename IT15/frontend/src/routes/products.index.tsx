import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Trash2, Plus, X, Eye } from "lucide-react";
import { toast } from "sonner";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader, StatusPill } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useApi, api } from "@/lib/api";
import { useSession } from "@/lib/auth-store";
import type { ProductDto, ProductRecipeTemplateDto } from "@/lib/api-types";

export const Route = createFileRoute("/products/")({
  head: () => ({ meta: [{ title: "Products — Brewlytics" }] }),
  component: () => (
    <ProtectedShell>
      <ProductsPage />
    </ProtectedShell>
  ),
});

function ProductsPage() {
  const { user } = useSession();
  const { data, loading, error, refresh } = useApi<ProductDto[]>("/products");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<ProductDto | null>(null);
  const [viewing, setViewing] = useState<ProductDto | null>(null);

  const products = data ?? [];
  const isOwner = user?.role === "Owner";
  const isManager = user?.role === "Manager";

  // Separate cafe templates and branch products for managers
  const cafeTemplates = isManager ? products.filter(p => p.cafeId && !p.branchId) : [];
  const branchProducts = isManager ? products.filter(p => p.branchId) : products;

  async function handleDelete(p: ProductDto) {
    if (!confirm(`Delete "${p.name}"? This will also delete its recipe template.`)) return;
    try {
      await api.delete(`/products/${p.productId}`);
      toast.success("Product deleted.");
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete.");
    }
  }

  async function handleMakeAvailable(template: ProductDto) {
    // Create a branch-specific product based on the cafe template
    try {
      await api.post("/products", {
        Name: template.name,
        Category: template.category,
        Price: template.price,
        Status: "Active"
      });
      toast.success(`${template.name} is now available at your branch.`);
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to make product available.");
    }
  }

  return (
    <>
      <PageHeader
        title="Products"
        subtitle={isOwner ? "Manage product catalog and recipe templates" : "Manage branch products"}
        actions={
          isOwner && (
            <Button onClick={() => setCreating(true)}>
              <Plus className="mr-1.5 h-4 w-4" /> Add Product
            </Button>
          )
        }
      />
      
      {error && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-destructive">Failed to load products.</p>
          </CardContent>
        </Card>
      )}
      
      {loading && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Loading…</p>
          </CardContent>
        </Card>
      )}
      
      {!loading && !error && products.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">
              {isOwner ? "No products yet. Create your first product template." : "No products available yet. Contact your cafe owner to add products."}
            </p>
          </CardContent>
        </Card>
      )}
      
      {/* Cafe Templates Section (Manager only) */}
      {isManager && cafeTemplates.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-4">Cafe Product Templates</h2>
          <p className="text-sm text-muted-foreground mb-4">
            These are products created by your cafe owner. Click "Make Available" to add them to your branch.
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {cafeTemplates.map((p) => {
              const recipeCount = p.recipeTemplates?.length ?? 0;
              // Check if this template is already available at the branch
              const isAvailable = branchProducts.some(bp => bp.name === p.name);
              
              return (
                <Card key={p.productId} className="border-dashed">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{p.name}</CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">{p.category}</p>
                      </div>
                      <span className="text-xs bg-muted px-2 py-1 rounded">Template</span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Suggested Price</span>
                        <span className="text-lg font-semibold">₱{p.price.toFixed(2)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Recipe</span>
                        <span className="text-sm">
                          {recipeCount > 0 ? `${recipeCount} ingredient${recipeCount > 1 ? 's' : ''}` : "No recipe"}
                        </span>
                      </div>
                      <div className="flex gap-2 pt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => setViewing(p)}
                        >
                          <Eye className="mr-1.5 h-3.5 w-3.5" /> View
                        </Button>
                        {!isAvailable ? (
                          <Button
                            size="sm"
                            className="flex-1"
                            onClick={() => handleMakeAvailable(p)}
                          >
                            Make Available
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="flex-1"
                            disabled
                          >
                            Already Available
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Branch Products Section */}
      {branchProducts.length > 0 && (
        <div>
          {isManager && <h2 className="text-lg font-semibold mb-4">Your Branch Products</h2>}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {branchProducts.map((p) => {
              const recipeCount = p.recipeTemplates?.length ?? 0;
              return (
                <Card key={p.productId}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{p.name}</CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">{p.category}</p>
                      </div>
                      <StatusPill status={p.status === "Active" ? "Active" : "Inactive"} />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Price</span>
                        <span className="text-lg font-semibold">₱{p.price.toFixed(2)}</span>
                      </div>
                      {isOwner && (
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Recipe</span>
                          <span className="text-sm">
                            {recipeCount > 0 ? `${recipeCount} ingredient${recipeCount > 1 ? 's' : ''}` : "No recipe"}
                          </span>
                        </div>
                      )}
                      <div className="flex gap-2 pt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => setViewing(p)}
                        >
                          <Eye className="mr-1.5 h-3.5 w-3.5" /> View
                        </Button>
                        {(isOwner || isManager) && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setEditing(p)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              onClick={() => handleDelete(p)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {creating && (
        <ProductCreator
          onClose={() => setCreating(false)}
          onCreate={refresh}
          isOwner={isOwner}
        />
      )}

      {editing && (
        <ProductEditor
          product={editing}
          onClose={() => setEditing(null)}
          onSave={refresh}
          isOwner={isOwner}
        />
      )}

      {viewing && (
        <ProductViewer
          product={viewing}
          onClose={() => setViewing(null)}
          isOwner={isOwner}
        />
      )}
    </>
  );
}

function ProductCreator({
  onClose,
  onCreate,
  isOwner,
}: {
  onClose: () => void;
  onCreate: () => void;
  isOwner: boolean;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [status, setStatus] = useState("Active");
  const [recipeTemplates, setRecipeTemplates] = useState<Omit<ProductRecipeTemplateDto, "templateId">[]>([]);

  function addIngredient() {
    setRecipeTemplates([...recipeTemplates, { ingredientName: "", unit: "g", quantityRequired: 0 }]);
  }

  function removeIngredient(index: number) {
    setRecipeTemplates(recipeTemplates.filter((_, i) => i !== index));
  }

  function updateIngredient(
    index: number,
    field: keyof Omit<ProductRecipeTemplateDto, "templateId">,
    value: string | number
  ) {
    setRecipeTemplates(
      recipeTemplates.map((ing, i) => (i === index ? { ...ing, [field]: value } : ing))
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    
    // Validate recipe templates
    const validTemplates = recipeTemplates.filter(
      (t) => t.ingredientName.trim() && t.quantityRequired > 0
    );

    try {
      await api.post("/products", {
        Name: name.trim(),
        Category: category.trim(),
        Price: Number(price),
        Status: status,
        RecipeTemplates: validTemplates.length > 0 ? validTemplates : undefined,
      });

      toast.success(`${name} created with ${validTemplates.length} ingredient(s).`);
      onCreate();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create product.");
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Product</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="name">Product Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Cappuccino"
                className="mt-1.5"
                required
              />
            </div>
            <div>
              <Label htmlFor="category">Category</Label>
              <Input
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Coffee"
                className="mt-1.5"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="price">Price (₱)</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1.5"
                required
              />
            </div>
            <div>
              <Label htmlFor="status">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {isOwner && (
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <Label>Recipe Template</Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Define generic ingredients that all branches will use
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={addIngredient}>
                  <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Ingredient
                </Button>
              </div>

              {recipeTemplates.length === 0 && (
                <p className="text-sm text-muted-foreground py-4 text-center border rounded-lg">
                  No ingredients added yet. Click "Add Ingredient" to start.
                </p>
              )}

              <div className="space-y-2">
                {recipeTemplates.map((ing, index) => (
                  <div key={index} className="flex items-end gap-2 p-3 border rounded-lg">
                    <div className="flex-1">
                      <Label className="text-xs">Ingredient Name</Label>
                      <Input
                        value={ing.ingredientName}
                        onChange={(e) => updateIngredient(index, "ingredientName", e.target.value)}
                        placeholder="e.g., Coffee Beans, Milk, Sugar"
                        className="mt-1"
                      />
                    </div>
                    <div className="w-28">
                      <Label className="text-xs">Unit</Label>
                      <Select
                        value={ing.unit}
                        onValueChange={(v) => updateIngredient(index, "unit", v)}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="g">g (grams)</SelectItem>
                          <SelectItem value="ml">ml (milliliters)</SelectItem>
                          <SelectItem value="pcs">pcs (pieces)</SelectItem>
                          <SelectItem value="oz">oz (ounces)</SelectItem>
                          <SelectItem value="cup">cup</SelectItem>
                          <SelectItem value="tbsp">tbsp (tablespoon)</SelectItem>
                          <SelectItem value="tsp">tsp (teaspoon)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-28">
                      <Label className="text-xs">Quantity</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={ing.quantityRequired || ""}
                        onChange={(e) =>
                          updateIngredient(index, "quantityRequired", Number(e.target.value))
                        }
                        className="mt-1"
                        placeholder="0.00"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeIngredient(index)}
                    >
                      <X className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Create Product</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ProductEditor({
  product,
  onClose,
  onSave,
  isOwner,
}: {
  product: ProductDto;
  onClose: () => void;
  onSave: () => void;
  isOwner: boolean;
}) {
  const [name, setName] = useState(product.name);
  const [category, setCategory] = useState(product.category);
  const [price, setPrice] = useState(String(product.price));
  const [status, setStatus] = useState(product.status);
  const [recipeTemplates, setRecipeTemplates] = useState<Omit<ProductRecipeTemplateDto, "templateId">[]>(
    product.recipeTemplates?.map((t) => ({
      ingredientName: t.ingredientName,
      unit: t.unit,
      quantityRequired: t.quantityRequired,
    })) ?? []
  );

  function addIngredient() {
    setRecipeTemplates([...recipeTemplates, { ingredientName: "", unit: "g", quantityRequired: 0 }]);
  }

  function removeIngredient(index: number) {
    setRecipeTemplates(recipeTemplates.filter((_, i) => i !== index));
  }

  function updateIngredient(
    index: number,
    field: keyof Omit<ProductRecipeTemplateDto, "templateId">,
    value: string | number
  ) {
    setRecipeTemplates(
      recipeTemplates.map((ing, i) => (i === index ? { ...ing, [field]: value } : ing))
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    
    // Validate recipe templates
    const validTemplates = recipeTemplates.filter(
      (t) => t.ingredientName.trim() && t.quantityRequired > 0
    );

    try {
      await api.put(`/products/${product.productId}`, {
        Name: name.trim(),
        Category: category.trim(),
        Price: Number(price),
        Status: status,
        RecipeTemplates: isOwner && validTemplates.length > 0 ? validTemplates : undefined,
      });
      toast.success(`${name} updated.`);
      onSave();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update product.");
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Product</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="ename">Product Name</Label>
              <Input
                id="ename"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5"
                required
              />
            </div>
            <div>
              <Label htmlFor="ecategory">Category</Label>
              <Input
                id="ecategory"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="eprice">Price (₱)</Label>
              <Input
                id="eprice"
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1.5"
                required
              />
            </div>
            <div>
              <Label htmlFor="estatus">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {isOwner && (
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <Label>Recipe Template</Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Update recipe ingredients for all branches
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={addIngredient}>
                  <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Ingredient
                </Button>
              </div>

              {recipeTemplates.length === 0 && (
                <p className="text-sm text-muted-foreground py-4 text-center border rounded-lg">
                  No ingredients. Click "Add Ingredient" to add.
                </p>
              )}

              <div className="space-y-2">
                {recipeTemplates.map((ing, index) => (
                  <div key={index} className="flex items-end gap-2 p-3 border rounded-lg">
                    <div className="flex-1">
                      <Label className="text-xs">Ingredient Name</Label>
                      <Input
                        value={ing.ingredientName}
                        onChange={(e) => updateIngredient(index, "ingredientName", e.target.value)}
                        placeholder="e.g., Coffee Beans, Milk, Sugar"
                        className="mt-1"
                      />
                    </div>
                    <div className="w-28">
                      <Label className="text-xs">Unit</Label>
                      <Select
                        value={ing.unit}
                        onValueChange={(v) => updateIngredient(index, "unit", v)}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="g">g (grams)</SelectItem>
                          <SelectItem value="ml">ml (milliliters)</SelectItem>
                          <SelectItem value="pcs">pcs (pieces)</SelectItem>
                          <SelectItem value="oz">oz (ounces)</SelectItem>
                          <SelectItem value="cup">cup</SelectItem>
                          <SelectItem value="tbsp">tbsp (tablespoon)</SelectItem>
                          <SelectItem value="tsp">tsp (teaspoon)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-28">
                      <Label className="text-xs">Quantity</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={ing.quantityRequired || ""}
                        onChange={(e) =>
                          updateIngredient(index, "quantityRequired", Number(e.target.value))
                        }
                        className="mt-1"
                        placeholder="0.00"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeIngredient(index)}
                    >
                      <X className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save Changes</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}


function ProductViewer({
  product,
  onClose,
  isOwner,
}: {
  product: ProductDto;
  onClose: () => void;
  isOwner: boolean;
}) {
  const recipeCount = product.recipeTemplates?.length ?? 0;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Product Details</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Product Name</Label>
              <p className="text-sm font-medium mt-1">{product.name}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Category</Label>
              <p className="text-sm font-medium mt-1">{product.category}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Price</Label>
              <p className="text-sm font-medium mt-1">₱{product.price.toFixed(2)}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Status</Label>
              <div className="mt-1">
                <StatusPill status={product.status === "Active" ? "Active" : "Inactive"} />
              </div>
            </div>
          </div>

          {isOwner && recipeCount > 0 && (
            <div className="border-t pt-4">
              <Label className="text-sm font-medium">Recipe Template</Label>
              <p className="text-xs text-muted-foreground mt-1 mb-3">
                {recipeCount} ingredient{recipeCount > 1 ? 's' : ''}
              </p>
              <div className="space-y-2">
                {product.recipeTemplates?.map((ingredient) => (
                  <div
                    key={ingredient.templateId}
                    className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2"
                  >
                    <div className="flex-1">
                      <div className="font-medium text-sm">{ingredient.ingredientName}</div>
                      <div className="text-xs text-muted-foreground">
                        {ingredient.quantityRequired} {ingredient.unit}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isOwner && recipeCount === 0 && (
            <div className="border-t pt-4">
              <Label className="text-sm font-medium">Recipe Template</Label>
              <p className="text-xs text-muted-foreground mt-2">No recipe template defined.</p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
