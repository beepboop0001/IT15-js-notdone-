using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace IT15.Models
{
    public class Receipt
    {
        [Key]
        public int ReceiptId { get; set; }

        [ForeignKey(nameof(Order))]
        public int OrderId { get; set; }

        public string ReceiptNumber { get; set; }

        public DateTime IssuedAt { get; set; }

        public virtual Orders Order { get; set; }
    }
}
