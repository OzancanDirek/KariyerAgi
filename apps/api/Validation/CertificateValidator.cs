using CareerPath.Api.Dtos.Certificate;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Utils;

namespace CareerPath.Api.Validation;

public static class CertificateValidator
{
    private const int MaxValidityYears = 50;

    public static CertificateRequest Normalize(CertificateRequest request)
    {
        request.Name = TextFieldValidator.RequiredText(request.Name, 200, ErrorCodes.CertificateNameRequired, ErrorCodes.CertificateTextTooLong);
        request.Issuer = TextFieldValidator.RequiredText(request.Issuer, 200, ErrorCodes.CertificateIssuerRequired, ErrorCodes.CertificateTextTooLong);
        request.CredentialId = TextFieldValidator.Text(request.CredentialId, 100, ErrorCodes.CertificateTextTooLong);
        request.VerificationUrl = TextFieldValidator.HttpsUrl(request.VerificationUrl, 300, ErrorCodes.CertificateUrlInvalid);
        if (request.ExpiryDate is not null && request.IssueDate is null)
        {
            throw new ApiException(ErrorCodes.CertificateIssueDateRequired);
        }
        DateRangeValidator.Ensure(request.IssueDate, request.ExpiryDate, ErrorCodes.CertificateInvalidDates, MaxValidityYears);
        return request;
    }
}
