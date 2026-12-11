using CareerPath.Api.Dtos.Certificate;
using CareerPath.Api.Dtos.Experience;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Validation;

public static class DateRangeChecks
{
    public static void Run()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        ExpectRejected("Eski tarih kabul edildi.", () => DateRangeValidator.Ensure(new DateOnly(1, 1, 1), null, ErrorCodes.ProjectInvalidDates));
        ExpectRejected("Gelecekteki başlangıç kabul edildi.", () => DateRangeValidator.Ensure(today.AddYears(1), null, ErrorCodes.ProjectInvalidDates));
        ExpectRejected("Başlangıçtan önceki bitiş kabul edildi.", () => DateRangeValidator.Ensure(today.AddYears(-2), today.AddYears(-3), ErrorCodes.ProjectInvalidDates));
        ExpectRejected("İzin verilen aralığın ötesindeki bitiş kabul edildi.", () => DateRangeValidator.Ensure(today, today.AddYears(11), ErrorCodes.EducationInvalidDates, 10));

        DateRangeValidator.Ensure(today.AddYears(-1), null, ErrorCodes.ProjectInvalidDates);
        DateRangeValidator.Ensure(today.AddYears(-1), today.AddYears(5), ErrorCodes.EducationInvalidDates, 10);

        ExpectRejected("Başlangıcı olmayan deneyim kabul edildi.", () => ExperienceValidator.Normalize(new ExperienceRequest { Position = "Geliştirici", Company = "Örnek" }));
        ExpectRejected("Veriliş tarihi olmadan geçerlilik bitişi kabul edildi.", () => CertificateValidator.Normalize(new CertificateRequest { Name = "AWS", Issuer = "Amazon", ExpiryDate = today.AddYears(1) }));
        CertificateValidator.Normalize(new CertificateRequest { Name = "AWS", Issuer = "Amazon", IssueDate = today.AddYears(-1), ExpiryDate = today.AddYears(2) });
    }

    private static void ExpectRejected(string failure, Action action)
    {
        try
        {
            action();
        }
        catch (ApiException)
        {
            return;
        }

        throw new Exception(failure);
    }
}
