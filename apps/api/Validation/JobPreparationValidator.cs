using System.Text.RegularExpressions;
using CareerPath.Api.Dtos.Recruitment;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Utils;

namespace CareerPath.Api.Validation;

public static class JobPreparationValidator
{
    private static readonly Regex International = new(@"^arbeitnow:[\p{L}\p{N}._~%+-]{1,240}$", RegexOptions.Compiled | RegexOptions.CultureInvariant);

    /// <summary>Pathora ilanında GUID, yurt dışı ilanında "arbeitnow:..." kimliği.</summary>
    public static string JobId(string? value)
    {
        if (Guid.TryParseExact(value, "D", out var id) && id != Guid.Empty) return id.ToString("D");
        return value is not null && International.IsMatch(value) ? value : throw new ApiException(ErrorCodes.Validation);
    }

    public static JobPreparationRequest Normalize(string jobId, JobPreparationRequest request)
    {
        if (request.Skill is null && request.Learned is null && request.Cv is null && request.Practice is null && request.Applied is null)
            throw new ApiException(ErrorCodes.Validation);
        return new JobPreparationRequest
        {
            Skill = request.Skill,
            Learned = TextFieldValidator.Text(request.Learned, 80, ErrorCodes.Validation),
            Cv = request.Cv,
            Practice = request.Practice,
            // Pathora ilanında başvuru gerçek başvuru kaydından okunur; elle işaretlenmez.
            Applied = International.IsMatch(jobId) ? request.Applied : null
        };
    }
}
