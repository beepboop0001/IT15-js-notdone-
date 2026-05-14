namespace IT15.DTOs
{
    public class StockOutResponseDto
    {
        public int StockOutId { get; set; }
        public int BranchId { get; set; }
        public string BranchName { get; set; }
        public int RecordedBy { get; set; }
        public string RecordedByName { get; set; }
        public DateTime DateRemoved { get; set; }
        public string Remarks { get; set; }
        public List<StockOutItemResponseDto> Items { get; set; } = new();
    }

    public class StockOutItemResponseDto
    {
        public int StockOutItemId { get; set; }
        public int StockOutId { get; set; }
        public int ItemId { get; set; }
        public string ItemName { get; set; }
        public string Unit { get; set; }
        public decimal QuantityRemoved { get; set; }
        public string Reason { get; set; }
    }

    public class StockOutCreateDto
    {
        public int BranchId { get; set; }
        public string? Remarks { get; set; }
        public List<StockOutItemCreateDto> Items { get; set; } = new();
    }

    public class StockOutItemCreateDto
    {
        public int ItemId { get; set; }
        public decimal QuantityRemoved { get; set; }
        public string Reason { get; set; } // Damage, Expired, Waste, Internal Use, Correction
    }
}
