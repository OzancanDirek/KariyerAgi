using CareerPath.Api.Infrastructure.Supabase;
using CareerPath.Api.Exceptions;
using Microsoft.AspNetCore.Mvc;
using CareerPath.Api.Repositories.Authentication;
using CareerPath.Api.Repositories.Session;
using CareerPath.Api.Repositories.Profile;
using CareerPath.Api.Repositories.CareerProfile;
using CareerPath.Api.Repositories.Experience;
using CareerPath.Api.Repositories.Education;
using CareerPath.Api.Repositories.Certificate;
using CareerPath.Api.Repositories.Project;
using CareerPath.Api.Repositories.Cv;
using CareerPath.Api.Services.Authentication;
using CareerPath.Api.Services.Session;
using CareerPath.Api.Services.Profile;
using CareerPath.Api.Services.CareerProfile;
using CareerPath.Api.Services.Experience;
using CareerPath.Api.Services.Education;
using CareerPath.Api.Services.Certificate;
using CareerPath.Api.Services.Project;
using CareerPath.Api.Services.Cv;
using ExperienceEntity = CareerPath.Api.Entities.Experience;
using EducationEntity = CareerPath.Api.Entities.Education;
using CertificateEntity = CareerPath.Api.Entities.Certificate;
using ProjectEntity = CareerPath.Api.Entities.Project;
using CareerPath.Api.Security;
using CareerPath.Api.Infrastructure.Gemini;
using CareerPath.Api.Repositories.CvAnalysis;
using CareerPath.Api.Services.CvAnalysis;
using CareerPath.Api.Repositories.CvDraft;
using CareerPath.Api.Services.CvDraft;
using CareerPath.Api.Repositories.Skill;
using CareerPath.Api.Services.Skill;
using CareerPath.Api.Repositories.Roadmap;
using CareerPath.Api.Services.Roadmap;
using CareerPath.Api.Repositories.LearningResource;
using CareerPath.Api.Services.LearningResource;
using CareerPath.Api.Repositories.CustomCareer;
using CareerPath.Api.Services.CustomCareer;
using CareerPath.Api.Repositories.Company;
using CareerPath.Api.Repositories.Job;
using CareerPath.Api.Repositories.JobApplication;
using CareerPath.Api.Repositories;
using CareerPath.Api.Repositories.Role;
using CareerPath.Api.Repositories.CompanyMembership;
using CareerPath.Api.Services.Company;
using CareerPath.Api.Services.Job;
using CareerPath.Api.Services.JobApplication;
using CareerPath.Api.Services.CompanyMembership;
using CareerPath.Api.Services.HiringAccess;
using CareerPath.Api.Repositories.AccountClosure;
using CareerPath.Api.Services.AccountClosure;
using CareerPath.Api.Services.Quiz;
using CareerPath.Api.Services.InternationalJob;
using CareerPath.Api.Enums;
using CvDraftEntity = CareerPath.Api.Entities.CvDraft;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddSwaggerGen();
builder.Services.AddHttpContextAccessor();
builder.Services.Configure<ApiBehaviorOptions>(options =>
{
    options.InvalidModelStateResponseFactory = context =>
    {
        var messages = context.ModelState
            .Where(entry => entry.Value?.Errors.Count > 0)
            .SelectMany(entry => entry.Value!.Errors.Select(error => $"{entry.Key}: {error.ErrorMessage}"));
        var response = ApiErrorResponseFactory.Create(
            ErrorCodes.Validation,
            context.HttpContext.Request.Path.ToString(),
            string.Join(" ", messages));
        return new BadRequestObjectResult(response);
    };
});
builder.Services.AddSingleton<SupabaseRequestFactory>();
builder.Services.AddHttpClient<SupabaseAuthClient>();
builder.Services.AddHttpClient<SupabaseRestClient>();
builder.Services.AddHttpClient<SupabasePrivateStorageClient>();
builder.Services.AddScoped<CvRepository>();
builder.Services.AddScoped<ICvService, CvServiceImpl>();
builder.Services.AddScoped<CvAnalysisRepository>();
builder.Services.AddScoped<ICvAnalysisService, CvAnalysisServiceImpl>();
builder.Services.AddScoped<CandidateRecordStore<CvDraftEntity>>();
builder.Services.AddScoped<CvDraftRepository>();
builder.Services.AddScoped<ICvDraftService, CvDraftServiceImpl>();
builder.Services.AddScoped<SkillRepository>();
builder.Services.AddSingleton<SkillNameCatalog>();
builder.Services.AddScoped<JobSkillMatchService>();
builder.Services.AddScoped<CareerPath.Api.Repositories.JobPreparation.JobPreparationRepository>();
builder.Services.AddScoped<ISkillService, SkillServiceImpl>();
builder.Services.AddScoped<RoadmapRepository>();
builder.Services.AddScoped<LearningResourceRepository>();
builder.Services.AddSingleton<QuizBankStore>();
builder.Services.AddScoped<QuizBankGenerator>();
builder.Services.AddHttpClient<GeminiQuizWriter>(client => client.Timeout = TimeSpan.FromSeconds(100));
builder.Services.AddScoped<CustomCareerRepository>();
builder.Services.AddScoped<RoleRepository>();
builder.Services.AddScoped<CompanyRepository>();
builder.Services.AddScoped<JobRepository>();
builder.Services.AddScoped<JobApplicationRepository>();
builder.Services.AddScoped<JobMatchRepository>();
builder.Services.AddScoped<JobMatchService>();
builder.Services.AddScoped<AccountClosureRepository>();
builder.Services.AddScoped<IAccountClosureService, AccountClosureServiceImpl>();
builder.Services.AddHttpClient<GeminiJobMatcher>();
builder.Services.AddScoped<CompanyMembershipRepository>();
builder.Services.AddScoped<HiringAccessService>();
builder.Services.AddScoped<ICompanyService, CompanyServiceImpl>();
builder.Services.AddScoped<IJobService, JobServiceImpl>();
builder.Services.AddMemoryCache();
builder.Services.AddHttpClient<InternationalJobFeed>(client => client.DefaultRequestHeaders.UserAgent.ParseAdd("CareerPath/1.0"));
builder.Services.AddHttpClient<GeminiInterviewCoach>(client => client.Timeout = TimeSpan.FromSeconds(60));
builder.Services.AddHttpClient<GeminiWritingAssistant>(client => client.Timeout = TimeSpan.FromSeconds(60));
builder.Services.AddScoped<CareerPath.Api.Repositories.Interview.InterviewQuotaRepository>();
builder.Services.AddScoped<IJobApplicationService, JobApplicationServiceImpl>();
builder.Services.AddScoped<ICompanyMembershipService, CompanyMembershipServiceImpl>();
builder.Services.AddScoped<ICustomCareerService, CustomCareerServiceImpl>();
builder.Services.AddHttpClient<GeminiCareerSkillSuggester>();
builder.Services.AddScoped<ILearningResourceService, LearningResourceServiceImpl>();
builder.Services.AddScoped<RoadmapTaskRepository>();
builder.Services.AddScoped<CustomRoadmapTaskRepository>();
builder.Services.AddScoped<IRoadmapService, RoadmapServiceImpl>();
builder.Services.AddScoped<IRoadmapTaskService, RoadmapTaskServiceImpl>();
builder.Services.AddHttpClient<GeminiCvAnalyzer>();
builder.Services.AddHttpClient<GeminiRoadmapPlanner>();
builder.Services.AddSingleton<ReadyRoadmapPlans>();
builder.Services.AddSingleton<SkillGuideCatalog>();
builder.Services.AddHttpClient<GeminiTranslator>(client => client.Timeout = TimeSpan.FromSeconds(60));
builder.Services.AddScoped<CandidateRecordStore<ExperienceEntity>>();
builder.Services.AddScoped<CandidateRecordStore<EducationEntity>>();
builder.Services.AddScoped<CandidateRecordStore<CertificateEntity>>();
builder.Services.AddScoped<CandidateRecordStore<ProjectEntity>>();
builder.Services.AddScoped<AuthenticationRepository>();
builder.Services.AddScoped<SessionRepository>();
builder.Services.AddScoped<ProfileRepository>();
builder.Services.AddScoped<CareerProfileRepository>();
builder.Services.AddScoped<ExperienceRepository>();
builder.Services.AddScoped<EducationRepository>();
builder.Services.AddScoped<CertificateRepository>();
builder.Services.AddScoped<ProjectRepository>();
builder.Services.AddScoped<IAuthenticationService, AuthenticationServiceImpl>();
builder.Services.AddScoped<ISessionService, SessionServiceImpl>();
builder.Services.AddScoped<HttpRequestContext>();
builder.Services.AddScoped<CurrentUserContextProvider>();
builder.Services.AddScoped<IProfileService, ProfileServiceImpl>();
builder.Services.AddScoped<ICareerProfileService, CareerProfileServiceImpl>();
builder.Services.AddScoped<IExperienceService, ExperienceServiceImpl>();
builder.Services.AddScoped<IEducationService, EducationServiceImpl>();
builder.Services.AddScoped<ICertificateService, CertificateServiceImpl>();
builder.Services.AddScoped<IProjectService, ProjectServiceImpl>();
builder.Services.AddCors(options => options.AddPolicy("web", policy => policy
    .WithOrigins(builder.Configuration["Web:Origin"] ?? "http://localhost:3000")
    .AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();
app.UseMiddleware<GlobalExceptionHandler>();
app.UseSwagger(options => options.RouteTemplate = "api/openapi/{documentName}.json");
app.UseSwaggerUI(options =>
{
    options.RoutePrefix = "api/docs";
    options.SwaggerEndpoint("/api/openapi/v1.json", "CareerPath API v1");
});
app.UseCors("web");
var candidateOnlyPaths = new[]
{
    "/api/career-profile", "/api/educations", "/api/experiences", "/api/certificates",
    "/api/projects", "/api/cv", "/api/cv-drafts", "/api/skills",
    "/api/roadmap", "/api/custom-careers", "/api/quiz/attempts", "/api/quiz/generate",
    "/api/interview", "/api/cover-letter", "/api/recommendation-feedback", "/api/job-preparations"
};
app.Use(async (context, next) =>
{
    if (candidateOnlyPaths.Any(path => context.Request.Path.StartsWithSegments(path)))
    {
        await context.RequestServices.GetRequiredService<HiringAccessService>()
            .RequireRoleAsync(AccountRole.Aday);
    }
    await next(context);
});
app.MapControllers();
app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));
app.Run();
