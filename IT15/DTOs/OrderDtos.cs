namespace IT15.DTOs
{
    // ── Orders ──
    public class OrderResponseDto
    {
        public int OrderId { get; set; }
        public int BranchId { get; set; }
        public int UserId { get; set; }
        public decimal TotalAmount { get; set; }
        public DateTime OrderDate { get; set; }
    }

    public class OrderCreateDto
    {
        public int BranchId { get; set; }
        public int UserId { get; set; }
        public decimal TotalAmount { get; set; }
    }

    // ── OrderItem ──
    public class OrderItemResponseDto
    {
        public int OrderItemId { get; set; }
        public int OrderId { get; set; }
        public int ProductId { get; set; }
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public decimal SubTotal { get; set; }
    }

    public class OrderItemCreateDto
    {
        public int OrderId { get; set; }
        public int ProductId { get; set; }
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public decimal SubTotal { get; set; }
    }

    // ── Receipt ──
    public class ReceiptResponseDto
    {
        public int ReceiptId { get; set; }
        public int OrderId { get; set; }
        public string ReceiptNumber { get; set; }
        public DateTime IssuedAt { get; set; }
    }

    public class ReceiptCreateDto
    {
        public int OrderId { get; set; }
        public string ReceiptNumber { get; set; }
    }
}
