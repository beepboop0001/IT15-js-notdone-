import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Save } from "lucide-react";
import { toast } from "sonner";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useApi, api } from "@/lib/api";
import type { ProductDto, InventoryItemDto, ProductRecipeDto } from "@/lib/api-types";

export const Route = createFileRoute("/products/recipe-mapping")({
  head: () => ({ meta: [{ title: "Recipe Mapping — Brewlytics" }] }),
  component: () => (
    <ProtectedShell>
      <RecipeMappingPage />
    </ProtectedShell>
  ),
});

function RecipeMappingPage() {
  const products = useApi<ProductDto[]>("/products");
  const inventory = useApi<InventoryItemDto[]>("/inventoryitems");
  const recipes = useApi<ProductRecipeDto[]>("/productrecipes");

  const [mappings, setMappings] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);

  const allProducts = products.data ?? [];
  
  // Get cafe templates (products with cafeId and no branchId)
  const cafeTemplates = allProducts.filter(p => p.cafeId && !p.branchId);
  
  // Get branch products (products with branchId)
  const branchProducts = allProducts.filter(p => p.branchId);
  
  // For each branch product, find its cafe template by matching name
  const productsWithTemplates = branchProducts.map(branchProduct => {
    const template = cafeTemplates.find(t => t.name === branchProduct.name);
    return {
      ...branchProduct,
      recipeTemplates: template?.recipeTemplates ?? []
    };
  }).filter(p => p.recipeTemplates.length > 0);
  
  const inventoryItems = inventory.data ?? [];
  const existingRecipes = recipes.data ?? [];

  async function handleSave(productId: number) {
    setSaving(true);
    try {
      const product = productsWithTemplates.find(p => p.productId === productId);
      if (!product || !product.recipeTemplates) return;

      // Delete existing recipes for this product
      const existing = existingRecipes.filter(r => r.productId === productId);
      for (const recipe of existing) {
        await api.delete(`/productrecipes/${recipe.recipeId}`);
      }

      // Create new recipes based on mappings
      for (const template of product.recipeTemplates) {
        const key = `${productId}-${template.templateId}`;
        const itemId = mappings[key];
        
        if (itemId) {
          await api.post("/productrecipes", {
            ProductId: productId,
            ItemId: itemId,
            QuantityRequired: template.quantityRequired
          });
        }
      }

      toast.success(`Recipe mapping saved for ${product.name}`);
      recipes.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save mapping");
    } finally {
      setSaving(false);
    }
  }

  function getMapping(productId: number, templateId: number): number | undefined {
    const key = `${productId}-${templateId}`;
    if (mappings[key]) return mappings[key];
    
    // Check existing recipes
    const product = productsWithTemplates.find(p => p.productId === productId);
    const template = product?.recipeTemplates?.find(t => t.templateId === templateId);
    if (!template) return undefined;

    // Find existing recipe by matching ingredient name
    const existing = existingRecipes.find(r => {
      if (r.productId !== productId) return false;
      const item = inventoryItems.find(i => i.itemId === r.itemId);
      return item?.name.toLowerCase().includes(template.ingredientName.toLowerCase());
    });

    return existing?.itemId;
  }

  function setMapping(productId: number, templateId: number, itemId: number) {
    const key = `${productId}-${templateId}`;
    setMappings({ ...mappings, [key]: itemId });
  }

  if (products.loading || inventory.loading || recipes.loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">Loading...</p>
        </CardContent>
      </Card>
    );
  }

  if (productsWithTemplates.length === 0) {
    return (
      <>
        <PageHeader
          title="Recipe Mapping"
          subtitle="Map recipe ingredients to your inventory items"
          actions={
            <Button asChild variant="outline">
              <Link to="/products">
                <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Products
              </Link>
            </Button>
          }
        />
        <Card>
          <CardContent className="pt-6">
            <div className="py-12 text-center">
              <p className="text-muted-foreground mb-2">
                No products with recipes available yet.
              </p>
              <p className="text-sm text-muted-foreground">
                Make products available from the cafe templates first.
              </p>
            </div>
          </CardContent>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Recipe Mapping"
        subtitle="Map recipe template ingredients to your actual inventory items"
        actions={
          <Button asChild variant="outline">
            <Link to="/products">
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Products
            </Link>
          </Button>
        }
      />

      <div className="space-y-6">
        {productsWithTemplates.map((product) => {
          const templates = product.recipeTemplates ?? [];
          const allMapped = templates.every(t => getMapping(product.productId, t.templateId!));

          return (
            <Card key={product.productId}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{product.name}</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      {templates.length} ingredient{templates.length > 1 ? 's' : ''} to map
                    </p>
                  </div>
                  <Button
                    onClick={() => handleSave(product.productId)}
                    disabled={saving || !allMapped}
                    size="sm"
                  >
                    <Save className="mr-1.5 h-3.5 w-3.5" />
                    {allMapped ? "Save Mapping" : "Map All First"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {templates.map((template) => {
                    const currentMapping = getMapping(product.productId, template.templateId!);
                    
                    return (
                      <div key={template.templateId} className="border rounded-lg p-3 bg-muted/30">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm">{template.ingredientName}</div>
                            <div className="text-xs text-muted-foreground mt-0.5">
                              Required: {template.quantityRequired} {template.unit}
                            </div>
                          </div>
                          <div className="w-48 flex-shrink-0">
                            <Select
                              value={currentMapping?.toString()}
                              onValueChange={(v) => setMapping(product.productId, template.templateId!, Number(v))}
                            >
                              <SelectTrigger className="h-9 text-sm">
                                <SelectValue placeholder="Select item" />
                              </SelectTrigger>
                              <SelectContent>
                                {inventoryItems.map((item) => (
                                  <SelectItem key={item.itemId} value={item.itemId.toString()}>
                                    {item.name} ({item.quantity} {item.unit})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
