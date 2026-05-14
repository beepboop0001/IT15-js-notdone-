using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class Cafe
{
    public int CafeId { get; set; }

    public string? Name { get; set; }

    public string? Address { get; set; }

    public string? OwnerName { get; set; }

    public string? ContactEmail { get; set; }

    public string? ContactPhone { get; set; }

    public string? Status { get; set; }

    public DateTime CreatedAt { get; set; }

    public virtual ICollection<Aiprediction> Aipredictions { get; set; } = new List<Aiprediction>();

    public virtual ICollection<Branch> Branches { get; set; } = new List<Branch>();

    public virtual ICollection<Product> Products { get; set; } = new List<Product>();

    public virtual ICollection<Report> Reports { get; set; } = new List<Report>();

    public virtual ICollection<Subscription> Subscriptions { get; set; } = new List<Subscription>();

    public virtual ICollection<User> Users { get; set; } = new List<User>();
}
