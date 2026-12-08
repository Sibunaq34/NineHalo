using APINineHalo.Entities;
using Dapper;
using System.Data;
namespace APINineHalo.Repository;
public class CompraRepository(IDbConnectionF dbFactory)
{
    private const int LicensePageSize = 3;
    public async Task<IEnumerable<PurchasedLicenseDto>> GetPurchasedLicensesAsync(int actor)
    {
        using var connection = dbFactory.CreateConnection();
        return await connection.QueryAsync<PurchasedLicenseDto>(
            "sp_nh_compras_licencias", new { actor }, commandType: CommandType.StoredProcedure);
    }

    public async Task<PurchasedLicensePage> GetPurchasedLicensePageAsync(int actor, int page, int? idLicencia,
        DateOnly? desde, DateOnly? hasta)
    {
        using var connection = dbFactory.CreateConnection();
        var before = hasta is { } lastDay && lastDay < DateOnly.MaxValue
            ? lastDay.AddDays(1).ToDateTime(TimeOnly.MinValue)
            : (DateTime?)null;
        var rows = (await connection.QueryAsync<PurchasedLicenseDto>("sp_nh_compras_licencias_pagina", new
        {
            actor, idLicencia, desde = desde?.ToDateTime(TimeOnly.MinValue), before,
            limite = LicensePageSize + 1, salto = (page - 1L) * LicensePageSize
        }, commandType: CommandType.StoredProcedure)).AsList();

        var types = await connection.QueryAsync<PurchasedLicenseType>(
            "sp_nh_compras_licencias_tipos", new { actor }, commandType: CommandType.StoredProcedure);

        return new PurchasedLicensePage(rows.Take(LicensePageSize), types, page, rows.Count > LicensePageSize);
    }

    public async Task<PurchaseDto?> RegisterPurchaseAsync(int idUsuario,int idLicencia)
    {
        using var connection=dbFactory.CreateConnection();
        var id=await connection.QuerySingleAsync<ulong>("sp_registrar_compra",new{p_usuario=idUsuario,p_licencia=idLicencia,p_referencia=(string?)null},commandType:CommandType.StoredProcedure);
        return await connection.QuerySingleAsync<PurchaseDto>("sp_nh_compras_compra_por_id",
            new { id, actor = idUsuario }, commandType: CommandType.StoredProcedure);
    }
}
