namespace IT15.DTOs
{
    // ── StockIn (Header) ──
    public class StockInResponseDto
    {
        public int StockInId { get; set; }
        public int BranchId { get; set; }
        public string BranchName { get; set; }
        public int? SupplierId { get; set; }
        public string SupplierName { get; set; }
        public int? SupplierOrderId { get; set; }
        public int ReceivedBy { get; set; }
        public string ReceivedByName { get; set; }
        public DateTime DateReceived { get; set; }
        public string Remarks { get; set; }
        public List<StockInItemResponseDto> Items { get; set; }
    }

    public class StockInCreateDto
    {
        public int BranchId { get; set; }
        public int? SupplierId { get; set; }
        public int? SupplierOrderId { get; set; }
        public string? Remarks { get; set; }
        public List<StockInItemCreateDto> Items { get; set; }
    }

    // ── StockInItem (Line Items) ──
    public class StockInItemResponseDto
    {
        public int StockInItemId { get; set; }
        public int StockInId { get; set; }
        public int ItemId { get; set; }
        public string ItemName { get; set; }
        public string Unit { get; set; }
        public decimal QuantityReceived { get; set; }
        public decimal UnitCost { get; set; }
        public decimal TotalCost { get; set; }
        public DateTime? ExpirationDate { get; set; }
        public string BatchNumber { get; set; }
    }

    public class StockInItemCreateDto
    {
        public int ItemId { get; set; }
        public decimal QuantityReceived { get; set; }
        public decimal UnitCost { get; set; }
        public DateTime? ExpirationDate { get; set; }
        public string? BatchNumber { get; set; }
    }
}
