// Shared response DTOs from the ASP.NET backend (camelCase).
// Aligned with the actual backend DTO classes.

export interface CafeDto {
  cafeId: number;
  name: string;
  address: string;
  ownerName?: string;
  contactEmail?: string;
  contactPhone?: string;
  status: string;
  createdAt: string;
}

export interface BranchDto {
  branchId: number;
  cafeId: number;
  name: string;
  managerName?: string;
  managerId?: number;
  isActive: boolean;
  deactivatedAt?: string;
  deactivationReason?: string;
  createdAt: string;
  managers?: BranchManagerDto[];
}

export interface BranchManagerDto {
  userId: number;
  name: string;
  createdAt: string;
}

export interface UserDto {
  userId: number;
  cafeId: number | null;
  branchId: number | null;
  name: string;
  role: string;
  username: string;
  email?: string;
  phone?: string;
  isActive: boolean;
  deactivatedAt?: string;
  deactivationReason?: string;
  createdBy?: number;
  createdAt: string;
}

export interface LoginResponseDto {
  userId: number;
  name: string;
  role: string;
  cafeId: number | null;
  branchId: number | null;
  cafeName?: string;
  branchName?: string;
  mustChangePassword?: boolean;
}

export interface ProductDto {
  productId: number;
  cafeId?: number;
  branchId?: number;
  name: string;
  category: string;
  price: number;
  status: string;
  recipeTemplates?: ProductRecipeTemplateDto[];
  stockStatus?: "ok" | "low" | "out";
}

export interface ProductRecipeTemplateDto {
  templateId?: number;
  ingredientName: string;
  unit: string;
  quantityRequired: number;
}

export interface OrderDto {
  orderId: number;
  branchId: number;
  userId: number;
  totalAmount: number;
  orderDate: string;
}

export interface OrderItemDto {
  orderItemId: number;
  orderId: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  subTotal: number;
}

export interface ReceiptDto {
  receiptId: number;
  orderId: number;
  receiptNumber: string;
  issuedAt: string;
}

export interface InventoryItemDto {
  itemId: number;
  branchId: number;
  branchName: string;
  name: string;
  unit: string;
  quantity: number;
  threshold: number;
  costPerUnit: number;
  status: string;
}

export interface StockMovementDto {
  movementId: number;
  itemId: number;
  branchId: number;
  recordedBy: number;
  movementType: string;
  quantity: number;
  referenceId: number | null;
  movementDate: string;
}

export interface StockInDto {
  stockInId: number;
  branchId: number;
  branchName: string;
  supplierId: number | null;
  supplierName: string;
  supplierOrderId: number | null;
  receivedBy: number;
  receivedByName: string;
  dateReceived: string;
  remarks: string;
  items: StockInItemDto[];
}

export interface StockInItemDto {
  stockInItemId: number;
  stockInId: number;
  itemId: number;
  itemName: string;
  unit: string;
  quantityReceived: number;
  unitCost: number;
  totalCost: number;
  expirationDate: string | null;
  batchNumber: string;
}

export interface StockOutDto {
  stockOutId: number;
  branchId: number;
  branchName: string;
  recordedBy: number;
  recordedByName: string;
  dateRemoved: string;
  remarks: string;
  items: StockOutItemDto[];
}

export interface StockOutItemDto {
  stockOutItemId: number;
  stockOutId: number;
  itemId: number;
  itemName: string;
  unit: string;
  quantityRemoved: number;
  reason: string;
}

export interface ProductRecipeDto {
  recipeId: number;
  productId: number;
  itemId: number;
  quantityRequired: number;
}

export interface SupplierDto {
  supplierId: number;
  name: string;
  phoneNumber: string;
  email: string;
  address: string;
  paymentTerms: string;
  status: string;
  createdDate: string;
  contact: string; // Legacy field for backward compatibility
}

export interface SupplierOrderDto {
  supplierOrderId: number;
  supplierId: number;
  supplierName: string;
  branchId: number;
  branchName: string;
  createdBy: number;
  createdByName: string;
  status: string;
  orderDate: string;
  expectedDelivery?: string;
  totalAmount: number;
  items: SupplierOrderItemDto[];
}

export interface SupplierOrderItemDto {
  supplierOrderItemId: number;
  supplierOrderId: number;
  itemId: number;
  itemName: string;
  unit: string;
  quantity: number;
  cost: number;
  subtotal: number;
}

export interface ExpenseDto {
  expenseId: number;
  branchId: number;
  recordedBy: number;
  category: string;
  amount: number;
  description: string;
  expenseDate: string;
  branchName?: string;
}

export interface FinancialTransactionDto {
  transactionId: number;
  branchId: number;
  orderId: number | null;
  type: string;
  amount: number;
  description: string;
  transactionDate: string;
  branchName?: string;
}

export interface SubscriptionPlanDto {
  planId: number;
  planName: string;
  price: number;
  durationDays: number;
  features: string;
  maxEmployees: number;
  maxBranches: number;
  isArchived: boolean;
  archivedAt?: string;
}

export interface SubscriptionDto {
  subscriptionId: number;
  cafeId: number;
  planId: number;
  status: string;
  paymentReference?: string;
  requestedAt?: string;
  startDate?: string;
  endDate?: string;
  approvedBy?: number;
  approvedAt?: string;
  rejectionReason?: string;
  cafeName?: string;
  planName?: string;
}

export interface SalesSummaryDto {
  salesId: number;
  branchId: number;
  totalOrders: number;
  totalSales: number;
  summaryDate: string;
}

export interface AIPredictionDto {
  predictionId: number;
  cafeId: number;
  branchId: number;
  resultData: string;
  riskScore: number;
  generatedAt: string;
}

export interface BranchHealthForecastDto {
  forecastId: number;
  branchId: number;
  branchName: string;
  forecastDate: string;
  predictedProfit: number;
  healthStatus: string;
  generatedAt: string;
}

export interface BranchHealthSummaryDto {
  summaryId: number;
  branchId: number;
  branchName: string;
  baselineProfit: number;
  avgForecastProfit: number;
  healthyDays: number;
  almostUnhealthyDays: number;
  unhealthyDays: number;
  overallStatus: string;
  trend: string;
  alert: boolean;
  generatedAt: string;
}

export interface ReportDto {
  reportId: number;
  cafeId: number;
  branchId: number;
  generatedBy: number;
  reportType: string;
  generatedAt: string;
}

export interface AuditLogDto {
  auditId: number;
  userId: number;
  action: string;
  tableAffected: string;
  recordId: number;
  description: string;
  ipAddress: string;
  createdAt: string;
}

// SuperAdmin Management DTOs
export interface SuperAdminDto {
  userId: number;
  name: string;
  username: string;
  email?: string;
  phone?: string;
  isActive: boolean;
  createdAt: string;
  deactivatedAt?: string;
  deactivationReason?: string;
}

export interface InitializeSuperAdminDto {
  name: string;
  username: string;
  password: string;
  email: string;
  phone?: string;
}

export interface CreateSuperAdminDto {
  name: string;
  username: string;
  password: string;
  email: string;
  phone?: string;
}

export interface DeactivateSuperAdminDto {
  reason: string;
}
