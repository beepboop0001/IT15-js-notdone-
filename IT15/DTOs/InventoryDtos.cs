namespace IT15.DTOs
{
    // ── InventoryItem ──
    public class InventoryItemResponseDto
    {
        public int ItemId { get; set; }
        public int BranchId { get; set; }
        public string BranchName { get; set; }
        public string Name { get; set; }
        public string Unit { get; set; }
        public decimal Quantity { get; set; }
        public decimal Threshold { get; set; }
        public decimal CostPerUnit { get; set; }
        public string Status { get; set; }
    }

    public class InventoryItemCreateDto
    {
        public int BranchId { get; set; }
        public string Name { get; set; }
        public string Unit { get; set; }
        public decimal Quantity { get; set; }
        public decimal Threshold { get; set; }
        public decimal CostPerUnit { get; set; }
        public string Status { get; set; }
    }

    // ── StockMovement ──
    public class StockMovementResponseDto
    {
        public int MovementId { get; set; }
        public int ItemId { get; set; }
        public int BranchId { get; set; }
        public int RecordedBy { get; set; }
        public string MovementType { get; set; }
        public decimal Quantity { get; set; }
        public int? ReferenceId { get; set; }
        public DateTime MovementDate { get; set; }
    }

    public class StockMovementCreateDto
    {
        public int ItemId { get; set; }
        public int BranchId { get; set; }
        public int RecordedBy { get; set; }
        public string MovementType { get; set; }
        public decimal Quantity { get; set; }
        public int? ReferenceId { get; set; }
    }
}
