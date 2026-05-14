namespace IT15.DTOs
{
    // ── Expense ──
    public class ExpenseResponseDto
    {
        public int ExpenseId { get; set; }
        public int BranchId { get; set; }
        public int RecordedBy { get; set; }
        public string Category { get; set; }
        public decimal Amount { get; set; }
        public string Description { get; set; }
        public DateTime ExpenseDate { get; set; }
        public string? BranchName { get; set; }
    }

    public class ExpenseCreateDto
    {
        public int BranchId { get; set; }
        public int RecordedBy { get; set; }
        public string Category { get; set; }
        public decimal Amount { get; set; }
        public string Description { get; set; }
        public DateTime ExpenseDate { get; set; }
    }

    // ── FinancialTransaction ──
    public class FinancialTransactionResponseDto
    {
        public int TransactionId { get; set; }
        public int BranchId { get; set; }
        public int? OrderId { get; set; }
        public string Type { get; set; }
        public decimal Amount { get; set; }
        public string Description { get; set; }
        public DateTime TransactionDate { get; set; }
        public string? BranchName { get; set; }
    }

    public class FinancialTransactionCreateDto
    {
        public int BranchId { get; set; }
        public int? OrderId { get; set; }
        public string Type { get; set; }
        public decimal Amount { get; set; }
        public string Description { get; set; }
        public DateTime TransactionDate { get; set; }
    }

    // ── Accountant Financial Dashboard ──
    public class BranchFinancialSummaryDto
    {
        public int BranchId { get; set; }
        public string BranchName { get; set; }
        public decimal TotalRevenue { get; set; }
        public decimal TotalExpenses { get; set; }
        public decimal NetProfit { get; set; }
        public int TotalTransactions { get; set; }
        public int TotalExpenseRecords { get; set; }
    }

    public class CafeFinancialDashboardDto
    {
        public int CafeId { get; set; }
        public string CafeName { get; set; }
        public decimal GrandTotalRevenue { get; set; }
        public decimal GrandTotalExpenses { get; set; }
        public decimal GrandNetProfit { get; set; }
        public List<BranchFinancialSummaryDto> Branches { get; set; } = new();
    }
}
