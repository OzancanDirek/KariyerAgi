import i18n from '../../i18n.js';

const mail = <a className="font-semibold text-[#3F6DA6] underline" href="mailto:kariyerbeceri@gmail.com">kariyerbeceri@gmail.com</a>;

export function LegalScreen({ kind, onNavigate }) {
  const english = i18n.language === 'en';
  const deletion = kind === 'deletion';
  return <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
    <article className="rounded-2xl border border-[#DCE4EC] bg-white p-6 leading-7 text-[#334155] shadow-sm sm:p-10">
      <p className="text-xs font-bold uppercase tracking-widest text-[#2F8F83]">Pathora / CareerPath</p>
      <h1 className="mt-3 text-3xl font-bold text-[#243B64]">{deletion ? (english ? 'Delete your account and data' : 'Hesabınızı ve verilerinizi silme') : (english ? 'Privacy Policy' : 'Gizlilik Politikası')}</h1>
      <p className="mt-2 text-sm text-[#667085]">{english ? 'Last updated: 3 December 2026' : 'Son güncelleme: 3 Aralık 2026'}</p>
      {deletion ? <>
        <p className="mt-6">{english ? 'You can request deletion of your account in the app or by email.' : 'Hesabınızı uygulama içinden veya e-postayla kapatma talebinde bulunabilirsiniz.'}</p>
        <h2 className="mt-7 text-xl font-semibold text-[#243B64]">{english ? 'In the app' : 'Uygulama içinden'}</h2>
        <p className="mt-2">{english ? 'Choose “Close my account” in the menu and complete the confirmation. Access stops immediately; applications disappear from employer views.' : 'Menüden “Hesabımı kapat” seçeneğini açıp ekrandaki onayı tamamlayın. Erişiminiz hemen kesilir; başvurularınız işveren ekranlarından kaldırılır.'}</p>
        <h2 className="mt-7 text-xl font-semibold text-[#243B64]">{english ? 'Outside the app' : 'Uygulama dışında'}</h2>
        <p className="mt-2">{english ? 'Email ' : 'Hesap silme talebinizi '}{mail}{english ? ' from your account email. Do not send your password or CV. We may verify ownership.' : ' adresine hesap e-postanızla gönderin. Şifrenizi veya CV dosyanızı göndermeyin. Hesap sahipliğini doğrulayabiliriz.'}</p>
        <h2 className="mt-7 text-xl font-semibold text-[#243B64]">{english ? 'Deletion schedule' : 'Silme takvimi'}</h2>
        <p className="mt-2">{english ? 'Permanent deletion is scheduled two calendar months after closure. The daily task removes private files, profile, CV, certificates, education, experience, skills, quiz, roadmap, application and related records, then the authentication account. Failed steps are retried. Legal records, provider backups and security logs may remain longer. Google Gemini’s retention period has not yet been verified.' : 'Kalıcı silme, kapatma talebinden iki takvim ayı sonrasına planlanır. Günlük görev özel dosyaları, profil, CV, sertifika, eğitim, deneyim, beceri, test, yol haritası, başvuru ve bağlı kayıtları, ardından kimlik hesabını siler; başarısız adımları yeniden dener. Yasal kayıtlar, sağlayıcı yedekleri ve güvenlik günlükleri daha uzun kalabilir. Gemini’nin saklama süresi henüz doğrulanmamıştır.'}</p>
        <p className="mt-5">{english ? 'Company owners must first transfer ownership to an active recruiting member.' : 'Şirket sahipleri önce sahipliği aktif bir işe alım üyesine devretmelidir.'}</p>
        <button type="button" onClick={() => onNavigate('legal/privacy')} className="mt-8 font-semibold text-[#3F6DA6] underline">{english ? 'Privacy Policy' : 'Gizlilik Politikası'}</button>
      </> : <>
        <p className="mt-6">{english ? 'Pathora (CareerPath) provides career development, job applications and employer recruiting tools. This policy applies to the web and mobile apps. Data controllers: Ozancan Direk and Mehmet Akif Tutal. Contact: ' : 'Pathora (CareerPath) kariyer gelişimi, iş başvurusu ve işveren işe alım araçları sunar. Bu metin web ve mobil uygulama için geçerlidir. Veri sorumluları Ozancan Direk ve Mehmet Akif Tutal’dır. İletişim: '}{mail}</p>
        <h2 className="mt-7 text-xl font-semibold text-[#243B64]">{english ? 'Data and purposes' : 'Veriler ve amaçlar'}</h2>
        <p className="mt-2">{english ? 'We process name, email, phone, city, profile photo, uploaded CV and certificate files, education, experience, projects, skills, career goals, quiz answers and results, roadmap progress, applications, cover letters and security records to operate the service and provide its features.' : 'Ad, e-posta, telefon, şehir, profil fotoğrafı, CV ve sertifika dosyaları, eğitim, deneyim, projeler, beceriler, kariyer hedefleri, test cevapları ve sonuçları, yol haritası ilerlemesi, başvurular, ön yazılar ve güvenlik kayıtları hizmeti sunmak için işlenir.'}</p>
        <h2 className="mt-7 text-xl font-semibold text-[#243B64]">{english ? 'Sharing and AI' : 'Paylaşım ve yapay zekâ'}</h2>
        <p className="mt-2">{english ? 'When you apply, authorized recruiting members of the company can see your contact and profile details, cover letter and selected CV. Requested CV analysis sends CV content to Google Gemini; employer job fit evaluation may send the selected CV and job criteria. Pathora stores the results and Supabase hosts the files and application data.' : 'Başvuruda ilgili şirketin yetkili işe alım üyeleri iletişim ve profil bilgilerinizi, ön yazınızı ve seçtiğiniz CV’yi görebilir. Talep ettiğiniz CV analizi CV içeriğini Google Gemini’ye gönderir; işverenin ilan uyumu değerlendirmesinde seçilen CV ve ilan ölçütleri gönderilebilir. Sonuçlar Pathora’da, dosyalar ve uygulama verileri Supabase’de saklanır.'}</p>
        <h2 className="mt-7 text-xl font-semibold text-[#243B64]">{english ? 'International processing and retention' : 'Yurt dışı işleme ve saklama'}</h2>
        <p className="mt-2">{english ? 'Supabase and Gemini may process data outside Türkiye. The appropriate safeguard for recurring transfers has not been verified as completed. Gemini’s input retention depends on the connected project’s terms; its exact period has not been verified. Account closure immediately blocks access and schedules permanent deletion two calendar months later; provider backups and security records may remain longer.' : 'Supabase ve Gemini verileri Türkiye dışında işleyebilir. Düzenli aktarım için uygun güvence tamamlanmış olarak doğrulanmamıştır. Gemini’nin girdi saklama koşulları bağlı projenin şartlarına göre değişir; kesin süre doğrulanmamıştır. Hesap kapatıldığında erişim hemen kesilir, kalıcı silme iki takvim ayı sonrasına planlanır; sağlayıcı yedekleri ve güvenlik kayıtları daha uzun kalabilir.'}</p>
        <h2 className="mt-7 text-xl font-semibold text-[#243B64]">{english ? 'Your rights' : 'Haklarınız'}</h2>
        <p className="mt-2">{english ? 'For access, correction or deletion requests, email ' : 'Erişim, düzeltme veya silme talepleriniz için '}{mail}{english ? '. We may verify account ownership.' : ' adresine yazın. Hesap sahipliğini doğrulayabiliriz.'}</p>
        <button type="button" onClick={() => onNavigate('legal/account-deletion')} className="mt-8 font-semibold text-[#3F6DA6] underline">{english ? 'Account deletion information' : 'Hesap silme bilgileri'}</button>
      </>}
    </article>
  </main>;
}
