import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader, Panel } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { useApi } from "@/lib/api";
import type { ProductDto } from "@/lib/api-types";

export const Route = createFileRoute("/products/recipes")({
  head: () => ({ meta: [{ title: "Product Recipes — Brewlytics" }] }),
  component: () => (
    <ProtectedShell>
      <RecipesPage />
    </ProtectedShell>
  ),
});

function RecipesPage() {
  const { data, loading, error } = useApi<ProductDto[]>("/products");
  
  const productsWithRecipes = (data ?? []).filter(p => p.recipeTemplates && p.recipeTemplates.length > 0);

  return (
    <>
      <PageHeader
        title="Product Recipes"
        subtitle="View recipe templates for all products"
        actions={
          <Button asChild variant="outline">
            <Link to="/products">
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Products
            </Link>
          </Button>
        }
      />
      {error && (
        <Panel title="Error">
          <p className="text-sm text-destructive">Failed to load recipes.</p>
        </Panel>
      )}
      {loading && (
        <Panel title="Loading">
          <p className="text-sm text-muted-foreground">Loading recipes…</p>
        </Panel>
      )}
      {!loading && !error && productsWithRecipes.length === 0 && (
        <Panel title="No recipes">
          <p className="text-sm text-muted-foreground mb-4">
            No product recipes defined yet. Add products with recipe templates from the Products page.
          </p>
          <Button asChild>
            <Link to="/products">Go to Products</Link>
          </Button>
        </Panel>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {productsWithRecipes.map((product) => {
          const ingredients = product.recipeTemplates ?? [];
          return (
            <Panel
              key={product.productId}
              title={product.name}
              action={
                <div className="text-xs text-muted-foreground">
                  ₱{product.price.toFixed(2)}
                </div>
              }
            >
              <div className="mb-3 text-xs text-muted-foreground">
                {product.category} · {ingredients.length} ingredient
                {ingredients.length === 1 ? "" : "s"}
              </div>
              <ul className="space-y-2 text-sm">
                {ingredients.map((ingredient) => (
                  <li
                    key={ingredient.templateId}
                    className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2"
                  >
                    <div className="flex-1">
                      <div className="font-medium">
                        {ingredient.ingredientName} - {ingredient.quantityRequired} {ingredient.unit}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          );
        })}
      </div>
    </>
  );
}
