# Testing Guide - Products & Branches

## Current Status
✅ Frontend built successfully and deployed to `wwwroot/`
✅ All routes properly configured
✅ Backend APIs verified and working

## What Was Fixed

### 1. Products Page (`/products`)
- ✅ Full CRUD functionality for products
- ✅ Add Product dialog with recipe ingredients
- ✅ Edit product functionality
- ✅ Delete product (also deletes recipes)
- ✅ Products automatically create recipe entries via API

### 2. Recipes Page (`/products/recipes`)
- ✅ Route properly configured at `/products/recipes`
- ✅ Displays all products with their ingredients
- ✅ Delete ingredient functionality
- ✅ Link back to Products page
- ✅ Navigation menu includes "Recipes" under Products module

### 3. Branch Management (`/admin/branches`)
- ✅ Add Branch dialog properly configured
- ✅ Dialog opens on button click
- ✅ Form validation for branch name (required)
- ✅ Manager name field (optional)
- ✅ Creates branch via `/api/branches` POST endpoint
- ✅ Edit and Delete functionality

## How to Test

### Testing on Port 5157 (Production Build)

1. **Start the Backend**
   - Press the "Run" button in Visual Studio
   - Backend should start on `http://localhost:5157`

2. **Login**
   - Navigate to `http://localhost:5157/login`
   - Username: `owner@brewlytics.dev`
   - Password: `Owner!Dev1`

3. **Test Products**
   - Navigate to Products → Product List
   - Click "Add Product" button
   - Fill in:
     - Product Name (e.g., "Cappuccino")
     - Category (e.g., "Coffee")
     - Price (e.g., "4.50")
     - Branch (select from dropdown)
     - Status (Active/Inactive)
   - Add ingredients:
     - Click "Add Ingredient"
     - Select inventory item from dropdown
     - Enter quantity
     - Can add multiple ingredients
   - Click "Create Product"
   - Product should appear in the table
   - Recipe should be created in database

4. **Test Recipes Page**
   - Navigate to Products → Recipes
   - Should see all products with their ingredients
   - Each product card shows:
     - Product name and price
     - Category and ingredient count
     - List of ingredients with quantities
   - Click trash icon to remove an ingredient
   - Click "Back to Products" to return

5. **Test Branch Management**
   - Navigate to Administration → Branch Management
   - Click "Add Branch" button
   - Dialog should open
   - Fill in:
     - Branch Name (required, e.g., "Downtown")
     - Manager Name (optional, e.g., "Jane Doe")
   - Click "Create Branch"
   - Branch should appear in the grid
   - Branch should be saved to database

## Troubleshooting

### If Recipes Page is Not Accessible
1. Check browser console for errors (F12)
2. Verify you're logged in as Owner role
3. Clear browser cache and hard refresh (Ctrl+Shift+R)
4. Check that route is `/products/recipes` (not `/recipes`)

### If Add Branch Button Doesn't Work
1. Check browser console for JavaScript errors
2. Verify the dialog component is rendering
3. Try clicking directly on the button text
4. Check that you have an active subscription (required for branch creation)

### If Changes Don't Appear
1. Make sure you ran `npm run build` in the frontend directory
2. Verify files were copied to `wwwroot/`
3. Hard refresh the browser (Ctrl+Shift+R)
4. Check that backend is running on port 5157

## Database Verification

### Check Products in Database
```sql
SELECT * FROM Products;
```

### Check Recipes in Database
```sql
SELECT pr.RecipeId, p.Name as ProductName, i.Name as IngredientName, pr.QuantityRequired
FROM ProductRecipes pr
JOIN Products p ON pr.ProductId = p.ProductId
JOIN InventoryItems i ON pr.ItemId = i.ItemId;
```

### Check Branches in Database
```sql
SELECT * FROM Branches;
```

## API Endpoints

### Products
- `GET /api/products` - Get all products
- `POST /api/products` - Create product
- `PUT /api/products/{id}` - Update product
- `DELETE /api/products/{id}` - Delete product

### Product Recipes
- `GET /api/productrecipes` - Get all recipes
- `POST /api/productrecipes` - Create recipe ingredient
- `DELETE /api/productrecipes/{id}` - Delete recipe ingredient

### Branches
- `GET /api/branches` - Get all branches
- `POST /api/branches` - Create branch
- `PUT /api/branches/{id}` - Update branch
- `DELETE /api/branches/{id}` - Delete branch

## Next Steps

After testing, if everything works:
1. Products should save to database with recipes
2. Recipes page should display all products with ingredients
3. Branches should be created and saved to database
4. All changes should persist after page refresh

If issues persist, check:
- Browser console for JavaScript errors
- Visual Studio output window for backend errors
- Network tab in browser DevTools to see API calls
