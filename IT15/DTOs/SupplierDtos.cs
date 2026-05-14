namespace IT15.DTOs
{
    // ── Supplier ──
    public class SupplierResponseDto
    {
        public int SupplierId { get; set; }
        public string Name { get; set; }
        public string PhoneNumber { get; set; }
        public string Email { get; set; }
        public string Address { get; set; }
        public string PaymentTerms { get; set; }
        public string Status { get; set; }
        public DateTime CreatedDate { get; set; }
        
        // Legacy field for backward compatibility
        public string Contact { get; set; }
    }

    public class SupplierCreateDto
    {
        public string Name { get; set; }
        public string PhoneNumber { get; set; }
        public string Email { get; set; }
        public string Address { get; set; }
        public string PaymentTerms { get; set; }
        public string Status { get; set; }
    }

    // ── SupplierOrder ──
    public class SupplierOrderResponseDto
    {
        public int SupplierOrderId { get; set; }
        public int SupplierId { get; set; }
        public string SupplierName { get; set; }
        public int BranchId { get; set; }
        public string BranchName { get; set; }
        public int CreatedBy { get; set; }
        public string CreatedByName { get; set; }
        public string Status { get; set; }
        public DateTime OrderDate { get; set; }
        public DateTime? ExpectedDelivery { get; set; }
        public decimal TotalAmount { get; set; }
        public List<SupplierOrderItemResponseDto> Items { get; set; }
    }

    public class SupplierOrderCreateDto
    {
        public int SupplierId { get; set; }
        public int BranchId { get; set; }
        public DateTime? ExpectedDelivery { get; set; }
        public List<SupplierOrderItemCreateDto> Items { get; set; }
    }

    // ── SupplierOrderItem ──
    public class SupplierOrderItemResponseDto
    {
        public int SupplierOrderItemId { get; set; }
        public int SupplierOrderId { get; set; }
        public int ItemId { get; set; }
        public string ItemName { get; set; }
        public string Unit { get; set; }
        public decimal Quantity { get; set; }
        public decimal Cost { get; set; }
        public decimal Subtotal { get; set; }
    }

    public class SupplierOrderItemCreateDto
    {
        public int ItemId { get; set; }
        public decimal Quantity { get; set; }
        public decimal Cost { get; set; }
    }
}
