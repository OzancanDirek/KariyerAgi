import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Go, Ic } from '../../design/icons.jsx';

const EMAIL = 'kariyerbeceri@gmail.com';

const content = {
  tr: {
    common: { contents: 'Bu sayfada', contact: 'İletişim', updated: 'Son güncelleme: 30 Aralık 2026' },
    privacy: {
      label: 'YASAL BİLGİLENDİRME',
      title: 'Gizlilik Politikası',
      intro: 'Hangi bilgileri işlediğimizi, nasıl kullandığımızı ve haklarınızı açıkça anlatıyoruz.',
      related: 'Hesap silme adımları',
      sections: [
        { id: 'scope', title: 'Kapsam ve iletişim', text: ['Pathora (CareerPath), adaylara kariyer gelişimi ve iş başvurusu, işverenlere ilan ve başvuru yönetimi sunar. Bu politika web sitesi ve mobil uygulama için geçerlidir. Veri sorumluları Ozancan Direk ve Mehmet Akif Tutal’dır.', 'Pathora 18 yaş ve üzeri kişiler içindir. 18 yaşından küçükseniz hesap açmayın. 18 yaşından küçük birine ait bir hesap olduğunu düşünüyorsanız bize yazın; durumu doğrulayıp hesabı kapatır ve verilerini sileriz.', 'Kişisel verilerinizle ilgili taleplerinizi kariyerbeceri@gmail.com adresine iletebilirsiniz. Talebi işlemeden önce hesabın size ait olduğunu doğrulayabiliriz.'] },
        { id: 'data', title: 'İşlediğimiz bilgiler', text: ['Ad, e-posta, telefon, şehir, profil fotoğrafı, CV ve sertifika dosyaları, eğitim, deneyim, projeler, beceriler, kariyer hedefleri, test cevapları ve sonuçları, yol haritası ilerlemesi, başvurular, ön yazılar, güvenlik ve işlem kayıtları işlenir.', 'CV veya serbest metin alanlarına eklediğiniz başka kişisel bilgiler de işlenebilir.'] },
        { id: 'sharing', title: 'Kullanım ve paylaşım', text: ['Bilgileri hesabınızı işletmek, kariyer özelliklerini sunmak, ilerlemeyi göstermek, başvuruları yönetmek, güvenliği sağlamak ve yasal talepleri karşılamak için kullanırız.', 'Bir ilana başvurduğunuzda adınız, iletişim ve profil bilgileriniz, ön yazınız ve seçtiğiniz CV ilgili şirketin yetkili işe alım üyelerine gösterilir.'] },
        { id: 'ai', title: 'Yapay zekâ ve yurt dışı işleme', text: ['Pathora’daki yapay zekâ özellikleri üçüncü taraf bir hizmet olan Google Gemini ile çalışır. Bir özelliği kullandığınızda o özellik için gereken bilgi Google’a gönderilir:'], items: ['CV analizi: seçtiğiniz CV’nin tamamı.', 'İlan uyumu: bir ilana CV’nizle başvurursanız şirketin yetkili işe alım üyeleri CV’nizin tamamını ilan ölçütleriyle karşılaştırmak için gönderebilir. Kararı işveren verir.', 'Mülakat provası: ilan metni, sorular ve yazdığınız yanıtlar.', 'Ön yazı taslağı: profil unvanınız, kariyer özetiniz, en çok 20 beceriniz, ilanın başlığı ve metni ile şirket adı.', 'CV cümlesi düzeltme: düzeltilmesini istediğiniz metin.', 'Yol haritası: hedef mesleğiniz ve açıklaması, deneyim seviyeniz, sahip olduğunuz ve eksik becerileriniz, CV’nizde görülen beceri işaretleri ve plan süresinden hesaplanan görev sayısı.', 'Özel meslek: yazdığınız meslek adı ve kayıtlı becerileriniz.', 'Ders ve test hazırlama: yalnızca becerinin adı ve konu başlığı; hazırlanan sorular doğru cevapları kontrol etmek için yeniden gönderilir. Adınız, profiliniz ve test cevaplarınız gönderilmez.', 'İlan ölçütü önerisi (işverenler): ilanın başlığı ve açıklaması.', 'Çeviri: uygulama dilini değiştirdiğinizde kayıtlı CV analizi veya plan metniniz.'], after: ['CV analizi, ilan uyumu, yol haritası, özel meslek ve çeviri sonuçları Pathora veritabanında tutulur. Mülakat yanıtları ve ön yazı taslağı veritabanımıza kaydedilmez; başvuruyla gönderdiğiniz ön yazı kaydedilir. CV dosyaları ve uygulama verileri Supabase altyapısında tutulur. Bu özellikleri kullanmak zorunda değilsiniz.', 'Supabase ve Gemini nedeniyle veriler Türkiye dışında işlenebilir. Düzenli aktarımlar için KVKK kapsamındaki uygun güvencelerin tamamlandığı henüz doğrulanmamıştır. Gemini’yi ücretli plan üzerinden kullanıyoruz. Google’ın bu plan için yayımladığı koşullara göre gönderilen içerik ve yanıtlar Google ürünlerini geliştirmek için kullanılmaz; kötüye kullanımı önlemek, güvenliği sağlamak ve yasal yükümlülükler için sınırlı bir süre saklanabilir. Google kesin süreyi belirtmediği için içeriğin hiç saklanmadığını taahhüt etmiyoruz. CV’nize gereksiz hassas bilgi eklemeyin.'] },
        { id: 'retention', title: 'Saklama ve silme', text: ['Hesap açıkken veriler hizmet için tutulur. Tekil CV kaydını arayüzden kaldırmak dosyanın hemen fiziksel silindiği anlamına gelmez.', 'Hesap kapatma talebinde erişim hemen kesilir. Kalıcı silme iki takvim ayı sonrasına planlanır. Günlük imha görevi özel dosyaları, hesabı ve bağlı kayıtları kaldırır; başarısız adımları yeniden dener. Yasal saklama yükümlülüğü bulunan kayıtlar, sağlayıcı yedekleri ve güvenlik günlükleri daha uzun süre kalabilir.'] },
        { id: 'rights', title: 'Haklarınız', text: ['Bilgilerinize erişim, düzeltme veya silme talepleriniz için kariyerbeceri@gmail.com adresine yazabilirsiniz. KVKK kapsamındaki diğer haklarınız saklıdır.'] },
      ],
    },
    deletion: {
      label: 'HESAP VE VERİ KONTROLÜ',
      title: 'Hesabınızı ve verilerinizi silme',
      intro: 'Hesap kapatma talebini uygulama içinden veya e-posta yoluyla başlatabilirsiniz.',
      related: 'Gizlilik Politikası',
      sections: [
        { id: 'in-app', title: 'Uygulama içinden', steps: ['Hesabınıza giriş yapın.', 'Menüdeki veya üst çubuktaki “Hesabımı kapat” seçeneğini açın.', 'Ekrandaki onayı tamamlayın. Mobil uygulamada da aynı seçeneği kullanabilirsiniz.'] },
        { id: 'outside', title: 'Uygulama dışında', text: ['Hesabınızla ilişkili e-posta adresinden kariyerbeceri@gmail.com adresine hesap silme talebi gönderin. Şifrenizi veya CV dosyanızı göndermeyin. Hesap sahipliğini doğrulamak için sizinle iletişime geçeriz ve talebinizi işleriz.'] },
        { id: 'schedule', title: 'Ne zaman, hangi veriler?', text: ['Kapatma talebi uygulamada tamamlandığında hesaba erişim hemen kesilir; başvurular işveren ekranlarından kaldırılır. Kalıcı imha talep tarihinden iki takvim ayı sonrasına planlanır.', 'Günlük görev Supabase’deki özel dosyaları, profil, CV, sertifika, eğitim, deneyim, beceri, test, yol haritası, başvuru ve bağlı uygulama kayıtlarını, ardından kimlik hesabını siler. Başarısız adımlar yeniden denenir.', 'Yasal saklama yükümlülüğü bulunan kayıtlar, sağlayıcı yedekleri ve güvenlik kayıtları daha uzun kalabilir. Google Gemini’ye daha önce gönderilen veriler Google’ın koşullarına göre sınırlı bir süre saklanabilir; Google kesin süreyi belirtmez.'] },
        { id: 'owners', title: 'Şirket sahipleri', text: ['Şirket sahibiyseniz hesabınızı kapatmadan önce sahipliği daveti kabul etmiş aktif bir işe alım üyesine devretmeniz gerekir. Yardım için bize yazın.'] },
      ],
    },
  },
  en: {
    common: { contents: 'On this page', contact: 'Contact', updated: 'Last updated: 30 December 2026' },
    privacy: {
      label: 'LEGAL INFORMATION',
      title: 'Privacy Policy',
      intro: 'Learn what information we process, how we use it and what rights you have.',
      related: 'Account deletion steps',
      sections: [
        { id: 'scope', title: 'Scope and contact', text: ['Pathora (CareerPath) provides career development and job applications for candidates, and recruiting tools for employers. This policy covers the website and mobile app. The data controllers are Ozancan Direk and Mehmet Akif Tutal.', 'Pathora is for people aged 18 and over. Do not create an account if you are under 18. If you believe an account belongs to someone under 18, email us; we will verify it, close the account and delete its data.', 'For personal data requests, email kariyerbeceri@gmail.com. We may verify account ownership before processing a request.'] },
        { id: 'data', title: 'Data we process', text: ['We process your name, email, phone, city, profile photo, CV and certificate files, education, experience, projects, skills, career goals, quiz answers and results, roadmap progress, applications, cover letters, and security and activity records.', 'CVs and free text fields may contain further personal information you provide.'] },
        { id: 'sharing', title: 'Use and sharing', text: ['We use information to operate your account, provide career features, show progress, manage applications, protect the service and respond to legal requests.', 'When you apply, authorized recruiting members of the relevant company can see your name, contact and profile details, cover letter and selected CV.'] },
        { id: 'ai', title: 'AI and international processing', text: ['AI features in Pathora run on Google Gemini, a third-party service. When you use a feature, the information it needs is sent to Google:'], items: ['CV analysis: the full CV you select.', 'Job fit: if you apply with a CV, authorized recruiting members of that company may send the full CV to compare it with the job criteria. The employer makes the decision.', 'Interview practice: the job text, the questions and the answers you write.', 'Cover letter draft: your profile title, career summary, up to 20 of your skills, the job title and text, and the company name.', 'CV sentence polishing: the text you ask us to improve.', 'Roadmap: your target job and its description, experience level, the skills you have and lack, skill hints found in your CV, and a task count based on the plan length.', 'Custom career: the job title you type and your saved skills.', 'Lesson and quiz preparation: only the skill name and topic; the generated questions are sent again to check the correct answers. Your name, profile and quiz answers are not sent.', 'Job criteria suggestion (employers): the job title and description.', 'Translation: your saved CV analysis or plan when you change the app language.'], after: ['Results of CV analysis, job fit, roadmap, custom career and translation are stored in the Pathora database. Interview answers and cover letter drafts are not saved in our database; a cover letter you submit with an application is. Supabase hosts CV files and application data. You do not have to use these features.', 'Supabase and Gemini may process data outside Türkiye. Completion of appropriate safeguards for these recurring transfers has not yet been verified. We use Gemini on a paid plan. Under the terms Google publishes for this plan, submitted content and responses are not used to improve Google products; they may be kept for a limited time to prevent misuse, maintain security and meet legal obligations. Google does not state an exact period, so we cannot promise that submitted content is never retained. Avoid unnecessary sensitive information in CVs.'] },
        { id: 'retention', title: 'Retention and deletion', text: ['Data is kept while your account is active. Removing an individual CV entry from the interface does not immediately delete the underlying file.', 'A closure request immediately blocks access and schedules permanent deletion two calendar months later. A daily purge removes private files, the account and related records, retrying failed steps. Records subject to legal retention, provider backups and security logs may remain longer.'] },
        { id: 'rights', title: 'Your rights', text: ['For access, correction or deletion requests, email kariyerbeceri@gmail.com. Your other rights under Turkish data protection law remain available.'] },
      ],
    },
    deletion: {
      label: 'ACCOUNT & DATA CONTROL',
      title: 'Delete your account and data',
      intro: 'You can start an account closure request in the app or by email.',
      related: 'Privacy Policy',
      sections: [
        { id: 'in-app', title: 'In the app', steps: ['Sign in to your account.', 'Open “Close my account” in the menu or top bar.', 'Complete the confirmation. The mobile app offers the same option.'] },
        { id: 'outside', title: 'Outside the app', text: ['Email kariyerbeceri@gmail.com from the address linked to your account to request deletion. Do not send your password or CV. We will contact you to verify ownership and process the request.'] },
        { id: 'schedule', title: 'What is deleted and when?', text: ['When closure is completed in the app, access stops immediately and applications disappear from employer views. Permanent deletion is scheduled two calendar months after the request.', 'A daily task removes private files from Supabase, profile, CV, certificates, education, experience, skills, quiz, roadmap, application and related records, then the authentication account. Failed steps are retried.', 'Records subject to legal retention, provider backups and security logs may remain longer. Content previously sent to Google Gemini may be kept for a limited time under Google’s terms; Google does not state an exact period.'] },
        { id: 'owners', title: 'Company owners', text: ['Before closing their account, company owners must transfer ownership to an active recruiting member who accepted the invitation. Email us for help.'] },
      ],
    },
  },
};

export function LegalScreen({ kind, onNavigate }) {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'tr';
  const locale = content[language];
  const deletion = kind === 'deletion';
  const page = deletion ? locale.deletion : locale.privacy;

  useEffect(() => {
    const previous = document.title;
    document.title = `${page.title} | Pathora`;
    return () => { document.title = previous; };
  }, [page.title]);

  return <main className="in">
    <header className="lh"><Ic n={deletion ? 'me' : 'shield'} s={38} /><h1>{page.title}</h1><p className="sub">{page.intro}</p><p className="meta"><span><Ic n="time" />{locale.common.updated}</span></p></header>
    <div className="lb2">
      <nav className="toc" aria-label={locale.common.contents}><p className="dim sm">{locale.common.contents}</p>{page.sections.map((section) => <button key={section.id} type="button" onClick={() => document.getElementById(section.id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>{section.title}</button>)}</nav>
      <div className="ls2">
        {page.sections.map((section) => <section key={section.id} id={section.id}><h2>{section.title}</h2>{section.text?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}{section.items && <ul className="plain">{section.items.map((item) => <li key={item}>{item}</li>)}</ul>}{section.after?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}{section.steps && <ol className="steps">{section.steps.map((step) => <li key={step}><span>{step}</span></li>)}</ol>}</section>)}
        <div className="row wrap"><a className="btn g brk" href={`mailto:${EMAIL}`}><Ic n="mail" s={20} />{locale.common.contact}: {EMAIL}</a><button type="button" className="btn g" onClick={() => onNavigate(deletion ? 'legal/privacy' : 'legal/account-deletion')}>{page.related} <Go /></button></div>
      </div>
    </div>
  </main>;
}
