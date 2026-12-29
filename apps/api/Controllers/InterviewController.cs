using CareerPath.Api.Utils;
using CareerPath.Api.Infrastructure.Gemini;
using CareerPath.Api.Security;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Repositories.Interview;
using System.Net;
using Microsoft.AspNetCore.Mvc;

namespace CareerPath.Api.Controllers;

[ApiController]
[Route("api/interview")]
public sealed class InterviewController(GeminiInterviewCoach coach, CurrentUserContextProvider currentUser, InterviewQuotaRepository quota, ILogger<InterviewController> logger) : ControllerBase
{
    public sealed record QuestionsRequest(string? JobText, string? Language);
    public sealed record ReviewRequest(string? JobText, List<InterviewAnswer>? Answers, string? Language);

    [HttpPost("questions")]
    public async Task<ActionResult<InterviewQuestions>> Questions(QuestionsRequest request, CancellationToken cancellationToken)
    {
        if (!ValidJobText(request.JobText) || !ValidLanguage(request.Language))
            return Error(ErrorCodes.InterviewInvalid, "İlan metni 100-10000 karakter olmalı ve dil seçimi geçerli olmalıdır.");
        var identity = await currentUser.ResolveAsync();
        var reservation = await quota.ReserveAsync(identity.AccessToken, cancellationToken);
        try
        {
            try { return await coach.CreateQuestionsAsync(request.JobText!.Trim(), request.Language!, cancellationToken); }
            catch (Exception error) when (IsGeminiError(error, cancellationToken)) { return GeminiError(error); }
        }
        finally { await FinishReservationAsync(reservation, identity.AccessToken); }
    }

    [HttpPost("review")]
    public async Task<ActionResult<InterviewFeedback>> Review(ReviewRequest request, CancellationToken cancellationToken)
    {
        if (request.Answers?.Any(item => item?.Answer?.Length > 3000) == true)
            return Error(ErrorCodes.InterviewInvalid, "Her yanıt en fazla 3000 karakter olabilir. Yanıtını kısaltıp yeniden gönder.");
        if (!ValidJobText(request.JobText) || !ValidLanguage(request.Language)
            || request.Answers is not { Count: 5 }
            || request.Answers.Any(item => item is null || string.IsNullOrWhiteSpace(item.Question) || item.Question.Length > 500
                || TextSanitizer.Clean(item.Answer).Length < 20
                || !TextSanitizer.HasMeaningfulLetters(item.Answer, 20)))
            return Error(ErrorCodes.InterviewInvalid, "Beş sorunun her birine en az 20 karakterlik anlamlı yanıt verin.");
        var identity = await currentUser.ResolveAsync();
        var reservation = await quota.ReserveAsync(identity.AccessToken, cancellationToken);
        try
        {
            try { return await coach.ReviewAsync(request.JobText!.Trim(), request.Answers, request.Language!, cancellationToken); }
            catch (Exception error) when (IsGeminiError(error, cancellationToken)) { return GeminiError(error); }
        }
        finally { await FinishReservationAsync(reservation, identity.AccessToken); }
    }

    private static bool ValidJobText(string? value) => value?.Trim().Length is >= 100 and <= 10000 && TextSanitizer.HasMeaningfulLetters(value, 20);
    private static bool ValidLanguage(string? value) => value is "tr" or "en";

    private ActionResult Error(ErrorDefinition definition, string? message = null) =>
        StatusCode(definition.Status, ApiErrorResponseFactory.Create(definition, HttpContext.Request.Path, message));

    private ActionResult GeminiError(Exception error) => Error(
        error is HttpRequestException { StatusCode: HttpStatusCode.TooManyRequests }
            ? ErrorCodes.InterviewProviderLimit
            : ErrorCodes.InterviewFailed);

    private static bool IsGeminiError(Exception error, CancellationToken cancellationToken) =>
        error is HttpRequestException or System.Text.Json.JsonException or InvalidOperationException or KeyNotFoundException or IndexOutOfRangeException
        || error is TaskCanceledException && !cancellationToken.IsCancellationRequested;

    private async Task FinishReservationAsync(Guid reservation, string token)
    {
        try { await quota.FinishAsync(reservation, token); }
        catch (Exception error) { logger.LogWarning(error, "Mülakat kota rezervasyonu serbest bırakılamadı."); }
    }
}
