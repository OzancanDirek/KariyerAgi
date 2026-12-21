using CareerPath.Api.Enums;
using System.Net.Mail;
using CareerPath.Api.Dtos;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Repositories.Authentication;
using CareerPath.Api.Repositories.AccountClosure;
using CareerPath.Api.Security;
using CareerPath.Api.Utils;

namespace CareerPath.Api.Services.Authentication;

public class AuthenticationServiceImpl : IAuthenticationService
{
    private readonly AuthenticationRepository repository;
    private readonly HttpRequestContext requestContext;
    private readonly IConfiguration configuration;
    private readonly AccountClosureRepository accountClosure;

    public AuthenticationServiceImpl(AuthenticationRepository repository, HttpRequestContext requestContext, IConfiguration configuration, AccountClosureRepository accountClosure)
    {
        this.repository = repository;
        this.requestContext = requestContext;
        this.configuration = configuration;
        this.accountClosure = accountClosure;
    }

    public async Task<RegisterResponse> RegisterAsync(RegisterRequest request)
    {
        request.Email = ValidateCredentials(request.Email, request.Password);
        request.Ad = TextFieldValidator.PersonName(request.Ad, 100, ErrorCodes.FullNameRequired, ErrorCodes.ProfileNameTooLong);
        request.Soyad = TextFieldValidator.PersonName(request.Soyad, 100, ErrorCodes.FullNameRequired, ErrorCodes.ProfileNameTooLong);
        request.Telefon = PhoneNumberUtils.NormalizeRequired(request.Telefon);

        if (!AccountRoleExtensions.TryFromDatabaseCode(request.Rol, out var role) || role == AccountRole.Yonetici)
        {
            throw new ApiException(ErrorCodes.InvalidRole);
        }

        request.Rol = role.ToDatabaseCode();

        if (await repository.PhoneExistsAsync(request.Telefon, requestContext.CancellationToken))
        {
            throw new ApiException(ErrorCodes.PhoneAlreadyRegistered);
        }

        try
        {
            return await repository.RegisterAsync(request, requestContext.CancellationToken);
        }
        catch (ApiException error) when (error.ErrorCode == ErrorCodes.AuthServiceFailed)
        {
            if (await repository.PhoneExistsAsync(request.Telefon, requestContext.CancellationToken))
            {
                throw new ApiException(ErrorCodes.PhoneAlreadyRegistered);
            }
            throw;
        }
    }

    public async Task<AuthSession> LoginAsync(LoginRequest request)
    {
        request.Email = ValidateCredentials(request.Email, request.Password);
        var session = await repository.LoginAsync(request, requestContext.CancellationToken);
        if (!await accountClosure.IsOpenAsync(session.AccessToken, requestContext.CancellationToken))
        {
            throw new ApiException(ErrorCodes.AccountClosed);
        }
        return session;
    }

    public Task LogoutAsync()
    {
        return repository.LogoutAsync(requestContext.AccessToken, requestContext.CancellationToken);
    }

    public Task RequestPasswordResetAsync(string? email)
    {
        var normalizedEmail = ValidateEmail(email);
        var origin = configuration["Web:Origin"]?.TrimEnd('/') ?? "http://localhost:3000";
        return repository.RequestPasswordResetAsync(normalizedEmail, origin, requestContext.CancellationToken);
    }

    public Task UpdatePasswordAsync(string? password)
    {
        if (StringUtils.IsBlank(password) || password!.Length < 6)
        {
            throw new ApiException(ErrorCodes.PasswordTooShort);
        }
        if (StringUtils.IsBlank(requestContext.AccessToken))
        {
            throw new ApiException(ErrorCodes.MissingToken);
        }
        return repository.UpdatePasswordAsync(password!, requestContext.AccessToken, requestContext.CancellationToken);
    }

    private static string ValidateCredentials(string? email, string? password)
    {
        var normalizedEmail = ValidateEmail(email);
        if (StringUtils.IsBlank(password) || password!.Length < 6)
        {
            throw new ApiException(ErrorCodes.PasswordTooShort);
        }

        return normalizedEmail;
    }

    private static string ValidateEmail(string? email)
    {
        var normalizedEmail = StringUtils.TrimRequired(email, ErrorCodes.InvalidEmail);
        if (!InputRules.IsValidEmail(normalizedEmail))
        {
            throw new ApiException(ErrorCodes.InvalidEmail);
        }

        return normalizedEmail;
    }
}
