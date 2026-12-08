namespace APINineHalo.Entities;

public sealed class PurchasedLicenseType
{
    public int IdLicencia { get; set; }
    public string Nombre { get; set; } = string.Empty;
}

public sealed record PurchasedLicensePage(IEnumerable<PurchasedLicenseDto> Licencias,
    IEnumerable<PurchasedLicenseType> Tipos, int Pagina, bool TieneSiguiente);

public sealed class PurchasedLicenseDto
{
    public string IdCompra { get; set; } = string.Empty;
    public string Nombre { get; set; } = string.Empty;
    public string? Descripcion { get; set; }
    public decimal Precio { get; set; }
    public DateTime FechaCompra { get; set; }
    public DateTime? FechaVencimiento { get; set; }
    public int DuracionMeses { get; set; }
    public int MaxJuegos { get; set; }
    public string? NumeroFactura { get; set; }
}
