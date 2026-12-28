namespace CareerPath.Api.Exceptions;

public class ErrorDefinition
{
    public string Code { get; }
    public string Message { get; }
    public int Status { get; }

    public ErrorDefinition(string code, string message, int status)
    {
        Code = code;
        Message = message;
        Status = status;
    }
}

public static class ErrorCodes
{
    public static readonly ErrorDefinition InterviewInvalid = new("INT-001", "Mülakat isteği geçersiz.", 400);
    public static readonly ErrorDefinition InterviewFailed = new("INT-002", "Mülakat provası oluşturulamadı. Lütfen tekrar deneyin.", 502);
    public static readonly ErrorDefinition InterviewProviderLimit = new("INT-003", "Yapay zekâ hizmetinin kotası doldu. Lütfen daha sonra tekrar deneyin.", 429);
    public static readonly ErrorDefinition InterviewDailyLimit = new("INT-004", "Günlük mülakat prova hakkın doldu. Yarın tekrar dene.", 429);
    public static readonly ErrorDefinition InterviewBusy = new("INT-005", "Devam eden bir mülakat isteğin var. Bitmesini bekle.", 409);
    public static readonly ErrorDefinition AccountClosed = new("ACC-001", "Bu hesap kapatılmıştır.", 403);
    public static readonly ErrorDefinition AccountClosureConfirmationRequired = new("ACC-002", "Hesabı kapatmak için onay metnini yazın.", 400);
    public static readonly ErrorDefinition AccountOwnsCompany = new("ACC-003", "Şirket sahibi hesabı kapatmadan önce sahipliği devretmelidir.", 409);
    public static readonly ErrorDefinition AccountClosureFailed = new("ACC-004", "Hesap kapatma işlemi tamamlanamadı.", 502);
    public static readonly ErrorDefinition Validation = new("VAL-001", "Gönderilen bilgiler geçersiz.", 400);
    public static readonly ErrorDefinition FullNameRequired = new("AUTH-001", "Ad ve soyad gereklidir.", 400);
    public static readonly ErrorDefinition InvalidRole = new("AUTH-002", "Hesap türü aday veya isveren olmalıdır.", 400);
    public static readonly ErrorDefinition InvalidEmail = new("AUTH-003", "Geçerli bir e-posta adresi girin.", 400);
    public static readonly ErrorDefinition PasswordTooShort = new("AUTH-004", "Şifre en az 6 karakter olmalıdır.", 400);
    public static readonly ErrorDefinition RefreshTokenRequired = new("AUTH-005", "Yenileme tokenı gereklidir.", 400);
    public static readonly ErrorDefinition InvalidCredentials = new("AUTH-006", "E-posta, şifre veya oturum bilgisi geçersiz.", 401);
    public static readonly ErrorDefinition EmailNotConfirmed = new("AUTH-007", "Giriş yapmak için e-postanızı doğrulayın.", 403);
    public static readonly ErrorDefinition EmailAlreadyRegistered = new("AUTH-008", "Bu e-posta adresiyle kayıtlı bir hesap var.", 409);
    public static readonly ErrorDefinition PhoneRequired = new("AUTH-015", "Telefon numarası gereklidir.", 400);
    public static readonly ErrorDefinition PhoneInvalid = new("AUTH-016", "Geçerli bir Türkiye cep telefonu numarası girin.", 400);
    public static readonly ErrorDefinition PhoneAlreadyRegistered = new("AUTH-017", "Bu telefon numarası başka bir hesapta kayıtlı.", 409);
    public static readonly ErrorDefinition MissingToken = new("AUTH-009", "Geçerli bir oturum tokenı gereklidir.", 401);
    public static readonly ErrorDefinition TooManyRequests = new("AUTH-010", "Çok fazla deneme yapıldı. Lütfen daha sonra tekrar deneyin.", 429);
    public static readonly ErrorDefinition AuthConfigurationMissing = new("AUTH-011", "Supabase bağlantı ayarları eksik.", 503);
    public static readonly ErrorDefinition AuthServiceUnavailable = new("AUTH-012", "Kimlik servisine ulaşılamıyor.", 503);
    public static readonly ErrorDefinition InvalidAuthResponse = new("AUTH-013", "Kimlik servisinden geçerli oturum bilgisi gelmedi.", 502);
    public static readonly ErrorDefinition AuthServiceFailed = new("AUTH-014", "Kimlik servisi işlemi tamamlayamadı.", 502);
    public static readonly ErrorDefinition PasswordUnchanged = new("AUTH-018", "Yeni şifre mevcut şifrenden farklı olmalıdır.", 422);
    public static readonly ErrorDefinition PasswordWeak = new("AUTH-019", "Bu şifre güvenlik koşullarını karşılamıyor. Daha güçlü bir şifre belirle.", 422);
    public static readonly ErrorDefinition PasswordRecoveryExpired = new("AUTH-020", "Şifre yenileme bağlantısının süresi dolmuş. Yeni bağlantı iste.", 401);
    public static readonly ErrorDefinition PasswordUpdateRejected = new("AUTH-021", "Bu şifre kaydedilemedi. Mevcut şifrenden farklı ve daha güçlü bir şifre dene.", 422);
    public static readonly ErrorDefinition LearningResourceForbidden = new("RES-001", "Kaynak yönetimi yetkiniz yok.", 403);
    public static readonly ErrorDefinition LearningResourceNotFound = new("RES-002", "Eğitim kaynağı bulunamadı.", 404);
    public static readonly ErrorDefinition LearningResourceUrlInvalid = new("RES-003", "Geçerli bir HTTPS kaynak bağlantısı girin.", 400);
    public static readonly ErrorDefinition RecruitmentForbidden = new("MKT-001", "Bu işlem için hesap türünüz uygun değil.", 403);
    public static readonly ErrorDefinition CompanyInvalid = new("COM-001", "Şirket bilgileri geçersiz.", 400);
    public static readonly ErrorDefinition CompanyNotFound = new("COM-002", "Şirket bulunamadı veya erişim izniniz yok.", 404);
    public static readonly ErrorDefinition CompanyOperationFailed = new("COM-003", "Şirket işlemi tamamlanamadı.", 502);
    public static readonly ErrorDefinition CompanyNotVerified = new("COM-004", "Şirket onaylanmadan ilan yayımlanamaz.", 409);
    public static readonly ErrorDefinition CompanyMemberNotFound = new("COM-005", "Şirket üyeliği veya daveti bulunamadı.", 404);
    public static readonly ErrorDefinition CompanyInviteAccountNotFound = new("COM-006", "Bu e-posta adresiyle kayıtlı işveren hesabı bulunamadı. Davet edilecek kişi önce kurumsal hesap açmalıdır.", 404);
    public static readonly ErrorDefinition CompanyInviteInvalid = new("COM-007", "Şirket daveti oluşturulamadı. Hesap türünü ve şirket yetkinizi kontrol edin.", 400);
    public static readonly ErrorDefinition CompanyTransferRecipientInvalid = new("COM-008", "Sahiplik yalnızca daveti kabul etmiş aktif bir işe alım çalışanına devredilebilir.", 400);
    public static readonly ErrorDefinition CompanyTransferFailed = new("COM-009", "Şirket sahipliği devredilemedi.", 502);
    public static readonly ErrorDefinition JobInvalid = new("JOB-001", "İlan bilgileri geçersiz.", 400);
    public static readonly ErrorDefinition JobNotFound = new("JOB-002", "İlan bulunamadı veya erişim izniniz yok.", 404);
    public static readonly ErrorDefinition JobOperationFailed = new("JOB-003", "İlan işlemi tamamlanamadı.", 502);
    public static readonly ErrorDefinition JobNotAcceptingApplications = new("JOB-004", "Bu ilan başvuru kabul etmiyor.", 409);
    public static readonly ErrorDefinition JobMatchCriteriaInvalid = new("JOB-005", "İlan ölçütleri 4-8 adet olmalı ve ağırlıkları toplam 100 etmelidir.", 400);
    public static readonly ErrorDefinition JobMatchNoCriteria = new("JOB-006", "Önce ilan değerlendirme ölçütlerini kaydedin.", 409);
    public static readonly ErrorDefinition JobMatchNoCv = new("JOB-007", "Bu başvuruda incelenebilir bir PDF CV bulunmuyor.", 409);
    public static readonly ErrorDefinition JobMatchFailed = new("JOB-008", "İlan uyumu değerlendirilemedi. Lütfen tekrar deneyin.", 502);
    public static readonly ErrorDefinition JobMatchServerNotConfigured = new("JOB-009", "İlan uyumu sunucu ayarı eksik.", 503);
    public static readonly ErrorDefinition ApplicationAlreadyExists = new("APP-001", "Bu ilana etkin bir başvurunuz zaten var.", 409);
    public static readonly ErrorDefinition ApplicationNotFound = new("APP-002", "Başvuru bulunamadı.", 404);
    public static readonly ErrorDefinition ApplicationOperationFailed = new("APP-003", "Başvuru işlemi tamamlanamadı.", 502);
    public static readonly ErrorDefinition ApplicationStatusInvalid = new("APP-005", "Başvuru aşaması geçersiz veya bu aşamaya geçilemiyor.", 409);
    public static readonly ErrorDefinition DuplicateRecord = new("APP-004", "Bu kayıt zaten mevcut.", 409);
    public static readonly ErrorDefinition Unexpected = new("SYS-001", "Beklenmeyen bir sistem hatası oluştu.", 500);
    public static readonly ErrorDefinition ProfileNotFound = new("PRO-001", "Profil bulunamadı.", 404);
    public static readonly ErrorDefinition ProfileNameTooLong = new("PRO-002", "Ad ve soyad en fazla 100 karakter olabilir.", 400);
    public static readonly ErrorDefinition ProfilePhoneTooLong = new("PRO-003", "Telefon en fazla 30 karakter olabilir.", 400);
    public static readonly ErrorDefinition ProfileLocationTooLong = new("PRO-004", "Konum en fazla 150 karakter olabilir.", 400);
    public static readonly ErrorDefinition ProfilePhotoUrlInvalid = new("PRO-005", "Geçerli bir HTTPS profil fotoğrafı adresi girin.", 400);
    public static readonly ErrorDefinition ProfileAccessDenied = new("PRO-006", "Bu profile erişim izniniz yok.", 403);
    public static readonly ErrorDefinition ProfileServiceUnavailable = new("PRO-007", "Profil servisine ulaşılamıyor.", 503);
    public static readonly ErrorDefinition ProfileServiceFailed = new("PRO-008", "Profil bilgileri işlenemedi.", 502);
    public static readonly ErrorDefinition ProfilePhotoInvalid = new("PRO-009", "JPG veya PNG biçiminde en fazla 3 MB fotoğraf yükleyin.", 400);
    public static readonly ErrorDefinition ProfilePhotoNotFound = new("PRO-010", "Profil fotoğrafı bulunamadı.", 404);
    public static readonly ErrorDefinition CareerProfileNotFound = new("CAR-001", "Aday kariyer profili bulunamadı.", 404);
    public static readonly ErrorDefinition CareerProfileTextTooLong = new("CAR-002", "Kariyer profili metni izin verilen uzunluğu aşıyor.", 400);
    public static readonly ErrorDefinition CareerProfileUrlInvalid = new("CAR-003", "Geçerli bir HTTPS bağlantısı girin.", 400);
    public static readonly ErrorDefinition CareerProfileLevelInvalid = new("CAR-004", "Geçersiz deneyim veya hedef kıdem seviyesi.", 400);
    public static readonly ErrorDefinition CareerProfileWorkModelInvalid = new("CAR-005", "Geçersiz çalışma modeli seçimi.", 400);
    public static readonly ErrorDefinition CareerProfileLocationInvalid = new("CAR-006", "En fazla 10 konum girilebilir; her biri 150 karakteri geçemez.", 400);
    public static readonly ErrorDefinition CareerProfileVisibilityInvalid = new("CAR-007", "Geçersiz profil görünürlüğü seçimi.", 400);
    public static readonly ErrorDefinition ExperienceRequiredFields = new("EXP-001", "Pozisyon ve şirket adı 1-150 karakter olmalıdır.", 400);
    public static readonly ErrorDefinition ExperienceInvalidDates = new("EXP-002", "Başlangıç tarihi gereklidir. Tarihler 1950 ile bugün arasında olmalı ve bitiş başlangıçtan önce olamaz.", 400);
    public static readonly ErrorDefinition ExperienceInvalidType = new("EXP-003", "Geçersiz çalışma tipi veya modeli.", 400);
    public static readonly ErrorDefinition ExperienceTextTooLong = new("EXP-004", "Konum veya açıklama izin verilen uzunluğu aşıyor.", 400);
    public static readonly ErrorDefinition ExperienceNotFound = new("EXP-005", "Deneyim kaydı bulunamadı.", 404);
    public static readonly ErrorDefinition ExperienceOperationFailed = new("EXP-006", "Deneyim kaydı tamamlanamadı.", 502);
    public static readonly ErrorDefinition EducationInstitutionRequired = new("EDU-001", "Kurum adı gereklidir.", 400);
    public static readonly ErrorDefinition EducationTextTooLong = new("EDU-002", "Eğitim bilgisi izin verilen uzunluğu aşıyor.", 400);
    public static readonly ErrorDefinition EducationInvalidDegree = new("EDU-003", "Geçersiz eğitim derecesi.", 400);
    public static readonly ErrorDefinition EducationInvalidDates = new("EDU-004", "Tarihler 1950 ile bugünden en fazla 10 yıl sonrası arasında olmalı ve bitiş başlangıçtan önce olamaz.", 400);
    public static readonly ErrorDefinition EducationInvalidGrade = new("EDU-005", "Not ortalaması veya not ölçeği geçersiz.", 400);
    public static readonly ErrorDefinition EducationNotFound = new("EDU-006", "Eğitim kaydı bulunamadı.", 404);
    public static readonly ErrorDefinition EducationOperationFailed = new("EDU-007", "Eğitim kaydı tamamlanamadı.", 502);
    public static readonly ErrorDefinition CertificateNameRequired = new("CER-001", "Sertifika adı gereklidir.", 400);
    public static readonly ErrorDefinition CertificateIssuerRequired = new("CER-002", "Veren kurum gereklidir.", 400);
    public static readonly ErrorDefinition CertificateTextTooLong = new("CER-003", "Sertifika bilgisi izin verilen uzunluğu aşıyor.", 400);
    public static readonly ErrorDefinition CertificateUrlInvalid = new("CER-004", "Geçerli bir HTTPS doğrulama bağlantısı girin.", 400);
    public static readonly ErrorDefinition CertificateInvalidDates = new("CER-005", "Veriliş tarihi 1950 ile bugün arasında olmalı; geçerlilik bitişi veriliş tarihinden önce olamaz.", 400);
    public static readonly ErrorDefinition CertificateIssueDateRequired = new("CER-011", "Geçerlilik bitiş tarihi girildiyse veriliş tarihi de gereklidir.", 400);
    public static readonly ErrorDefinition CertificateNotFound = new("CER-006", "Sertifika bulunamadı.", 404);
    public static readonly ErrorDefinition CertificateOperationFailed = new("CER-007", "Sertifika işlemi tamamlanamadı.", 502);
    public static readonly ErrorDefinition CertificateFileInvalid = new("CER-008", "PDF, JPG veya PNG biçiminde en fazla 10 MB dosya yükleyin.", 400);
    public static readonly ErrorDefinition CertificateStorageFailed = new("CER-009", "Sertifika belgesi işlenemedi.", 502);
    public static readonly ErrorDefinition CertificateDocumentNotFound = new("CER-010", "Sertifika belgesi bulunamadı.", 404);
    public static readonly ErrorDefinition PrivateStorageFailed = new("STO-001", "Özel dosya alanı işlemi tamamlanamadı.", 502);
    public static readonly ErrorDefinition ProjectNameRequired = new("PRJ-001", "Proje adı gereklidir.", 400);
    public static readonly ErrorDefinition ProjectTextTooLong = new("PRJ-002", "Proje bilgisi izin verilen uzunluğu aşıyor.", 400);
    public static readonly ErrorDefinition ProjectUrlInvalid = new("PRJ-003", "Geçerli bir HTTPS bağlantısı girin.", 400);
    public static readonly ErrorDefinition ProjectTechnologiesInvalid = new("PRJ-004", "En fazla 20 teknoloji eklenebilir; her biri 80 karakteri geçemez.", 400);
    public static readonly ErrorDefinition ProjectInvalidDates = new("PRJ-005", "Tarihler 1950 ile bugün arasında olmalı ve bitiş başlangıçtan önce olamaz.", 400);
    public static readonly ErrorDefinition ProjectNotFound = new("PRJ-006", "Proje bulunamadı.", 404);
    public static readonly ErrorDefinition ProjectOperationFailed = new("PRJ-007", "Proje işlemi tamamlanamadı.", 502);
    public static readonly ErrorDefinition SkillNotFound = new("SKL-001", "Beceri bulunamadı.", 404);
    public static readonly ErrorDefinition SkillNameInvalid = new("SKL-002", "Beceri adı 1 ile 80 karakter arasında olmalıdır.", 400);
    public static readonly ErrorDefinition SkillQuizRequired = new("SKL-003", "Bu beceriyi eklemek için önce beceri testini geçmelisin.", 409);
    public static readonly ErrorDefinition RoadmapPreviousWeekIncomplete = new("RDM-004", "Önce önceki haftanın görevlerini tamamlamalısın.", 409);
    public static readonly ErrorDefinition RoadmapWeeklyQuizRequired = new("RDM-005", "Sonraki haftaya geçmek için önceki haftanın mini testini geçmelisin.", 409);
    public static readonly ErrorDefinition WritingDailyLimit = new("WRT-001", "Günlük yazı asistanı hakkın doldu. Yarın tekrar dene.", 429);
    public static readonly ErrorDefinition WritingFailed = new("WRT-002", "Yazı asistanı yanıt veremedi. Daha sonra tekrar dene.", 502);
    public static readonly ErrorDefinition RoadmapPlannerNotConfigured = new("RDM-001", "Yol haritası yapay zekâ servisi yapılandırılmadı.", 503);
    public static readonly ErrorDefinition RoadmapPlannerFailed = new("RDM-002", "Kişisel çalışma planı oluşturulamadı. Lütfen tekrar deneyin.", 502);
    public static readonly ErrorDefinition RoadmapPlanInvalid = new("RDM-003", "Yapay zekâ geçerli bir çalışma planı oluşturamadı. Lütfen tekrar deneyin.", 502);
    public static readonly ErrorDefinition CustomCareerTitleInvalid = new("CCR-001", "Meslek adı 3 ile 100 karakter arasında olmalıdır.", 400);
    public static readonly ErrorDefinition CustomCareerDailyLimit = new("CCR-002", "Bugün için 2 meslek taslağı hakkınız doldu.", 429);
    public static readonly ErrorDefinition CustomCareerGenerationFailed = new("CCR-003", "Meslek becerileri oluşturulamadı. Lütfen tekrar deneyin.", 502);
    public static readonly ErrorDefinition CustomCareerNotFound = new("CCR-004", "Meslek taslağı bulunamadı.", 404);
    public static readonly ErrorDefinition CustomCareerAlreadyExists = new("CCR-005", "Bu meslek zaten kayıtlı. Yol haritandan seçebilir veya mevcut taslağını açabilirsin.", 409);
    public static readonly ErrorDefinition CvNotFound = new("CV-001", "CV dosyası bulunamadı.", 404);
    public static readonly ErrorDefinition CvFileInvalid = new("CV-002", "En fazla 10 MB boyutunda bir PDF dosyası yükleyin.", 400);
    public static readonly ErrorDefinition CvAnalysisNotConfigured = new("CV-006", "CV analizi henüz yapılandırılmadı.", 503);
    public static readonly ErrorDefinition CvAnalysisFailed = new("CV-007", "CV analizi tamamlanamadı.", 502);
    public static readonly ErrorDefinition CvDailyLimitReached = new("CV-008", "Günlük 2 CV analizi hakkınız doldu. Yeni haklar Türkiye saatiyle gece yarısı açılır.", 429);
    public static readonly ErrorDefinition CvOperationFailed = new("CV-005", "CV işlemi tamamlanamadı.", 502);
    public static readonly ErrorDefinition CvDraftNotFound = new("CV-009", "CV taslağı bulunamadı.", 404);
    public static readonly ErrorDefinition CvDraftInvalid = new("CV-010", "CV taslağının adı, şablonu veya içeriği geçersiz.", 400);
    public static readonly ErrorDefinition CvNotRecognized = new("CV-012", "Bu belge bir özgeçmişe benzemiyor. Deneyim, eğitim, beceri veya iletişim bilgilerini içeren CV dosyanı yükle.", 400);
    public static readonly ErrorDefinition CvDraftFieldInvalid = new("CV-013", "CV taslağında geçersiz bir tarih veya bağlantı var. Tarihleri ve LinkedIn, GitHub adreslerini kontrol et.", 400);
    public static readonly ErrorDefinition QuizSkillNotEligible = new("QZT-001", "Test yalnızca hedef mesleğinin becerileri veya kaydettiğin beceriler için hazırlanabilir.", 400);
    public static readonly ErrorDefinition QuizBeingPrepared = new("QZT-002", "Bu becerinin testi şu anda hazırlanıyor. Bir iki dakika sonra tekrar bak.", 409);
    public static readonly ErrorDefinition QuizDailyLimit = new("QZT-003", "Bugünkü yeni test hazırlama hakkın doldu. Yarın tekrar dene.", 429);
    public static readonly ErrorDefinition QuizGenerationFailed = new("QZT-004", "Test hazırlanamadı veya kalite kontrolünden geçemedi. Lütfen daha sonra tekrar dene.", 502);
    public static readonly ErrorDefinition QuizInReview = new("QZT-005", "Bu becerinin testi yönetici incelemesinde. Onaylanınca burada görünecek.", 409);
    public static readonly ErrorDefinition CvAnalysisConsentRequired = new("CV-011", "CV'yi yapay zekâ ile analiz etmek için işlem bilgilendirmesini onaylayın.", 400);
    public static readonly ErrorDefinition ContentTranslationFailed = new("AI-001", "İçerik çevirisi tamamlanamadı. Orijinal metin gösteriliyor.", 502);
}
