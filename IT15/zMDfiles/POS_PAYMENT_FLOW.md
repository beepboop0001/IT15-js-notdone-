# POS Payment Flow - Implementation Guide

## Overview
The POS system now includes a complete payment flow with payment method selection (Cash/GCash), QR code display for GCash payments, and order confirmation dialogs.

## Payment Flow Steps

### 1. Add Items to Cart
- Cashier/Manager selects products from the menu
- Products show stock status badges (OK, LOW STOCK, OUT OF STOCK)
- Out-of-stock items are disabled and cannot be added

### 2. Click "Charge" Button
- System validates cart is not empty
- Checks for low stock items

### 3. Low Stock Warning (if applicable)
- **Dialog appears if any items have low stock**
- Shows list of low stock items
- Options:
  * **Cancel**: Return to cart
  * **Proceed to Payment**: Continue despite low stock

### 4. Payment Method Selection
- **Dialog shows two payment options:**
  
  **Cash Payment:**
  - Icon: Wallet (green)
  - Description: "Physical payment"
  - Action: Processes order immediately
  
  **GCash Payment:**
  - Icon: Smartphone (blue)
  - Description: "QR Code payment"
  - Action: Shows QR code dialog

### 5a. Cash Payment Flow
- User clicks "Cash" button
- Order processes immediately
- Jumps to Success Dialog (Step 6)

### 5b. GCash Payment Flow
- User clicks "GCash" button
- **GCash QR Code Dialog appears:**
  * Shows QR code placeholder (ready for actual QR integration)
  * Displays total amount: ₱XX.XX
  * Instructions: "Ask customer to scan and confirm payment"
  * Buttons:
    - **Confirm Payment Received**: Process order after customer pays
    - **Cancel**: Return to payment method selection

### 6. Success Dialog
- **Shows order completion confirmation:**
  * Green checkmark icon
  * Order number (e.g., #123)
  * Payment method used (Cash or GCash)
  * Total amount paid
  * Buttons:
    - **View Receipt**: Opens receipt in new tab
    - **Start New Order**: Clears cart and closes dialog

## Backend Processing

When order is confirmed, the system automatically:

1. **Creates Order Record**
   - Stores order with branch, user, total amount, and timestamp

2. **Creates Order Items**
   - Links each cart item to the order
   - Records quantity, unit price, and subtotal

3. **Deducts Inventory**
   - Calculates required ingredients from product recipes
   - Deducts quantities from inventory
   - Creates stock movement records (MovementType="Sale")

4. **Creates Financial Transaction**
   - Records revenue transaction (Type="Sales Revenue")
   - Links to order for tracking

5. **Generates Receipt**
   - Creates receipt record with unique receipt number
   - Format: R-{orderId}-{timestamp}

## User Interface Features

### Payment Method Dialog
- **Clean, card-based layout**
- Large, clickable buttons with icons
- Color-coded for easy recognition:
  * Cash: Green (success color)
  * GCash: Blue (brand color)

### GCash QR Dialog
- **Centered QR code display area** (264x264px)
- Prominent amount display
- Clear instructions for cashier
- Two-step confirmation prevents accidental processing

### Success Dialog
- **Celebration-style confirmation**
- Large order number for easy reference
- Summary card with payment details
- Quick actions for next steps

## Technical Implementation

### State Management
```typescript
const [showPaymentDialog, setShowPaymentDialog] = useState(false);
const [paymentMethod, setPaymentMethod] = useState<"cash" | "gcash" | null>(null);
const [showGCashQR, setShowGCashQR] = useState(false);
const [showSuccessDialog, setShowSuccessDialog] = useState(false);
const [completedOrderId, setCompletedOrderId] = useState<number | null>(null);
```

### Payment Method Selection
```typescript
async function handlePaymentMethodSelect(method: "cash" | "gcash") {
  setPaymentMethod(method);
  setShowPaymentDialog(false);
  
  if (method === "gcash") {
    setShowGCashQR(true); // Show QR code
  } else {
    await processOrder(method); // Process immediately
  }
}
```

### Order Processing
```typescript
async function processOrder(method: "cash" | "gcash") {
  // 1. Validate user session
  // 2. Create order
  // 3. Create order items
  // 4. Create receipt
  // 5. Show success dialog
  // 6. Clear cart
}
```

## Future Enhancements

### GCash Integration
Currently shows a placeholder QR code. To integrate real GCash:

1. **Generate QR Code:**
   - Use GCash API to generate payment QR
   - Include order ID and amount
   - Display actual QR code image

2. **Payment Verification:**
   - Poll GCash API for payment status
   - Auto-confirm when payment received
   - Handle payment failures/timeouts

3. **QR Code Library:**
   ```bash
   npm install qrcode.react
   ```
   
   ```typescript
   import QRCode from "qrcode.react";
   
   <QRCode 
     value={gcashPaymentUrl} 
     size={256}
     level="H"
   />
   ```

### Additional Payment Methods
Easy to extend with more payment methods:
- Credit/Debit Card
- PayMaya
- Bank Transfer
- Store Credit

Just add new buttons to the payment method dialog and handle accordingly.

### Receipt Printing
- Add "Print Receipt" button to success dialog
- Integrate with thermal printer
- Generate PDF receipt for email

### Payment Analytics
- Track payment method usage
- Calculate processing fees per method
- Generate payment method reports

## Testing Checklist

### Cash Payment
- [ ] Add items to cart
- [ ] Click "Charge"
- [ ] Select "Cash" payment
- [ ] Verify order processes immediately
- [ ] Check success dialog shows correct info
- [ ] Verify inventory deducted
- [ ] Check financial transaction created

### GCash Payment
- [ ] Add items to cart
- [ ] Click "Charge"
- [ ] Select "GCash" payment
- [ ] Verify QR code dialog appears
- [ ] Check amount displayed correctly
- [ ] Click "Confirm Payment Received"
- [ ] Verify order processes
- [ ] Check success dialog shows "GCash" as method

### Low Stock Flow
- [ ] Add low stock item to cart
- [ ] Click "Charge"
- [ ] Verify low stock warning appears
- [ ] Click "Proceed to Payment"
- [ ] Verify payment method dialog appears
- [ ] Complete payment
- [ ] Verify order processes despite low stock

### Success Dialog Actions
- [ ] Click "View Receipt" - opens in new tab
- [ ] Click "Start New Order" - clears cart and closes dialog
- [ ] Verify can immediately start new order

### Edge Cases
- [ ] Cancel at payment method selection
- [ ] Cancel at GCash QR dialog
- [ ] Multiple orders in succession
- [ ] Order with out-of-stock items (should be blocked)

## Files Modified

### Frontend
- `frontend/src/routes/pos.order.tsx` - Complete payment flow implementation

### Icons Added
- `Wallet` - Cash payment icon
- `Smartphone` - GCash payment icon
- `CheckCircle` - Success confirmation icon

## User Roles
- **Manager**: Full access to POS and payment processing
- **Cashier**: Full access to POS and payment processing
- **Owner/Accountant**: Can view orders but cannot create them

## Summary

The POS now provides a professional, standard payment flow:
1. ✅ Cart management with stock warnings
2. ✅ Payment method selection (Cash/GCash)
3. ✅ GCash QR code display (ready for integration)
4. ✅ Order confirmation and success feedback
5. ✅ Quick access to receipt and new order
6. ✅ Automatic inventory and financial updates

The system is production-ready for cash payments and has the foundation for GCash integration.
