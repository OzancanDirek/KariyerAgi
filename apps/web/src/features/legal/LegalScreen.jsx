import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Clock3, Mail, ShieldCheck, UserRoundX } from 'lucide-react';

import { Go, Ic } from '../../design/icons.jsx';

const EMAIL = 'kariyerbeceri@gmail.com';

const content = {
  tr: {
    common: { contents: 'Bu sayfada', contact: 'İletişim', updated: 'Son güncelleme: 3 Aralık 2026' },
    privacy: {
      label: 'YASAL BİLGİLENDİRME',
      title: 'Gizlilik Politikası',
      intro: 'Hangi bilgileri işlediğimizi, nasıl kullandığımızı ve haklarınızı açıkça anlatıyoruz.',
      related: 'Hesap silme adımları',
      sections: [
        { id: 'scope', title: 'Kapsam ve iletişim', text: ['Pathora (CareerPath), adaylara kariyer gelişimi ve iş başvurusu, işverenlere ilan ve başvuru yönetimi sunar. Bu politika web sitesi ve mobil uygulama için geçerlidir. Veri sorumluları Ozancan Direk ve Mehmet Akif Tutal’dır.', 'Kişisel verilerinizle ilgili taleplerinizi kariyerbeceri@gmail.com adresine iletebilirsiniz. Talebi işlemeden önce hesabın size ait olduğunu doğrulayabiliriz.'] },
        { id: 'data', title: 'İşlediğimiz bilgiler', text: ['Ad, e-posta, telefon, şehir, profil fotoğrafı, CV ve sertifika dosyaları, eğitim, deneyim, projeler, beceriler, kariyer hedefleri, test cevapları ve sonuçları, yol haritası ilerlemesi, başvurular, ön yazılar, güvenlik ve işlem kayıtları işlenir.', 'CV veya serbest metin alanlarına eklediğiniz başka kişisel bilgiler de işlenebilir.'] },
        { id: 'sharing', title: 'Kullanım ve paylaşım', text: ['Bilgileri hesabınızı işletmek, kariyer özelliklerini sunmak, ilerlemeyi göstermek, başvuruları yönetmek, güvenliği sağlamak ve yasal talepleri karşılamak için kullanırız.', 'Bir ilana başvurduğunuzda adınız, iletişim ve profil bilgileriniz, ön yazınız ve seçtiğiniz CV ilgili şirketin yetkili işe alım üyelerine gösterilir.'] },
        { id: 'ai', title: 'Yapay zekâ ve yurt dışı işleme', text: ['CV analizi istediğinizde CV içeriği Google Gemini hizmetine gönderilir. İşverenin ilan uyumu değerlendirmesinde seçilen CV ve ilan ölçütleri de Gemini’ye gönderilebilir. Analiz sonuçları Pathora veritabanında, CV dosyaları ve uygulama verileri Supabase altyapısında tutulur.', 'Supabase ve Gemini nedeniyle veriler Türkiye dışında işlenebilir. Düzenli aktarımlar için KVKK kapsamındaki uygun güvencelerin tamamlandığı henüz doğrulanmamıştır. Gemini’nin girdileri saklama koşulları bağlı projenin şartlarına göre değişir; kesin süre doğrulanmadığı için içeriğin hiç saklanmadığını taahhüt etmiyoruz. CV’nize gereksiz hassas bilgi eklemeyin.'] },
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
        { id: 'schedule', title: 'Ne zaman, hangi veriler?', text: ['Kapatma talebi uygulamada tamamlandığında hesaba erişim hemen kesilir; başvurular işveren ekranlarından kaldırılır. Kalıcı imha talep tarihinden iki takvim ayı sonrasına planlanır.', 'Günlük görev Supabase’deki özel dosyaları, profil, CV, sertifika, eğitim, deneyim, beceri, test, yol haritası, başvuru ve bağlı uygulama kayıtlarını, ardından kimlik hesabını siler. Başarısız adımlar yeniden denenir.', 'Yasal saklama yükümlülüğü bulunan kayıtlar, sağlayıcı yedekleri ve güvenlik kayıtları daha uzun kalabilir. Google Gemini’ye daha önce gönderilen verilerin sağlayıcı tarafındaki silme süresi henüz doğrulanmamıştır.'] },
        { id: 'owners', title: 'Şirket sahipleri', text: ['Şirket sahibiyseniz hesabınızı kapatmadan önce sahipliği daveti kabul etmiş aktif bir işe alım üyesine devretmeniz gerekir. Yardım için bize yazın.'] },
      ],
    },
  },
  en: {
    common: { contents: 'On this page', contact: 'Contact', updated: 'Last updated: 3 December 2026' },
    privacy: {
      label: 'LEGAL INFORMATION',
      title: 'Privacy Policy',
      intro: 'Learn what information we process, how we use it and what rights you have.',
      related: 'Account deletion steps',
      sections: [
        { id: 'scope', title: 'Scope and contact', text: ['Pathora (CareerPath) provides career development and job applications for candidates, and recruiting tools for employers. This policy covers the website and mobile app. The data controllers are Ozancan Direk and Mehmet Akif Tutal.', 'For personal data requests, email kariyerbeceri@gmail.com. We may verify account ownership before processing a request.'] },
        { id: 'data', title: 'Data we process', text: ['We process your name, email, phone, city, profile photo, CV and certificate files, education, experience, projects, skills, career goals, quiz answers and results, roadmap progress, applications, cover letters, and security and activity records.', 'CVs and free text fields may contain further personal information you provide.'] },
        { id: 'sharing', title: 'Use and sharing', text: ['We use information to operate your account, provide career features, show progress, manage applications, protect the service and respond to legal requests.', 'When you apply, authorized recruiting members of the relevant company can see your name, contact and profile details, cover letter and selected CV.'] },
        { id: 'ai', title: 'AI and international processing', text: ['Requested CV analysis sends CV content to Google Gemini. An employer’s job fit assessment may also send the selected CV and job criteria to Gemini. Pathora stores generated results; Supabase hosts CV files and application data.', 'Supabase and Gemini may process data outside Türkiye. Completion of appropriate safeguards for these recurring transfers has not yet been verified. Gemini’s input retention depends on the connected project’s terms. Its exact period has not been verified, so we cannot promise that submitted content is never retained. Avoid unnecessary sensitive information in CVs.'] },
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
        { id: 'schedule', title: 'What is deleted and when?', text: ['When closure is completed in the app, access stops immediately and applications disappear from employer views. Permanent deletion is scheduled two calendar months after the request.', 'A daily task removes private files from Supabase, profile, CV, certificates, education, experience, skills, quiz, roadmap, application and related records, then the authentication account. Failed steps are retried.', 'Records subject to legal retention, provider backups and security logs may remain longer. The provider’s retention and deletion period for content previously sent to Google Gemini has not yet been verified.'] },
        { id: 'owners', title: 'Company owners', text: ['Before closing their account, company owners must transfer ownership to an active recruiting member who accepted the invitation. Email us for help.'] },
      ],
    },
  },
};

export function LegalScreen({ kind, onNavigate, candidate = false }) {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'tr';
  const locale = content[language];
  const deletion = kind === 'deletion';
  const page = deletion ? locale.deletion : locale.privacy;
  const Icon = deletion ? UserRoundX : ShieldCheck;

  useEffect(() => {
    const previous = document.title;
    document.title = `${page.title} | Pathora`;
    return () => { document.title = previous; };
  }, [page.title]);

  if (candidate) return <main className="in">
    <header className="lh"><Ic n={deletion ? 'me' : 'shield'} s={38} /><h1>{page.title}</h1><p className="sub">{page.intro}</p><p className="meta"><span><Ic n="time" />{locale.common.updated}</span></p></header>
    <div className="lb2">
      <nav className="toc" aria-label={locale.common.contents}><p className="dim sm">{locale.common.contents}</p>{page.sections.map((section) => <button key={section.id} type="button" onClick={() => document.getElementById(section.id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>{section.title}</button>)}</nav>
      <div className="ls2">
        {page.sections.map((section) => <section key={section.id} id={section.id}><h2>{section.title}</h2>{section.text?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}{section.steps && <ol className="steps">{section.steps.map((step) => <li key={step}><span>{step}</span></li>)}</ol>}</section>)}
        <div className="row wrap"><a className="btn g brk" href={`mailto:${EMAIL}`}><Ic n="mail" s={20} />{locale.common.contact}: {EMAIL}</a><button type="button" className="btn g" onClick={() => onNavigate(deletion ? 'legal/privacy' : 'legal/account-deletion')}>{page.related} <Go /></button></div>
      </div>
    </div>
  </main>;

  return <main className="min-h-[70vh] bg-wash px-4 py-8 text-ink sm:px-6 sm:py-12">
    <div className="mx-auto max-w-6xl overflow-hidden rounded-md border border-line bg-surface ">
      <div className="border-b border-line bg-wash px-6 py-9 sm:px-10 sm:py-12">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ok-bg text-ok"><Icon size={25} strokeWidth={1.8} /></div>
        
        <h1 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight text-ink sm:text-4xl">{page.title}</h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-muted sm:text-lg">{page.intro}</p>
        <p className="mt-5 flex items-center gap-2 text-sm text-soft"><Clock3 size={16} />{locale.common.updated}</p>
      </div>
      <div className="grid gap-8 px-6 py-8 sm:px-10 sm:py-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <p className="text-xs font-bold text-soft">{locale.common.contents}</p>
          <nav className="mt-4 flex flex-wrap gap-2 lg:flex-col" aria-label={locale.common.contents}>
            {page.sections.map(section => <a key={section.id} href={`#${section.id}`} className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-wash hover:text-ok">{section.title}</a>)}
          </nav>
        </aside>
        <div>
          {page.sections.map(section => <section key={section.id} id={section.id} className="scroll-mt-6 border-b border-line py-6 first:pt-0 last:border-0 last:pb-0">
            <h2 className="flex items-start gap-3 text-xl font-semibold text-ink"><span className="mt-1 h-5 w-1 shrink-0 rounded-full bg-ok" />{section.title}</h2>
            {section.text?.map(paragraph => <p key={paragraph} className="mt-3 text-[15px] leading-7 text-muted sm:text-base">{paragraph}</p>)}
            {section.steps && <ol className="mt-5 space-y-3">{section.steps.map((step, index) => <li key={step} className="flex items-start gap-3 text-[15px] leading-7 text-muted sm:text-base"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ok-bg text-xs font-bold text-ok">{index + 1}</span><span>{step}</span></li>)}</ol>}
          </section>)}
        </div>
      </div>
      <div className="flex flex-col gap-4 border-t border-line bg-surface px-6 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-10">
        <a href={`mailto:${EMAIL}`} className="inline-flex items-center gap-2 text-sm font-semibold text-ok hover:underline"><Mail size={17} />{locale.common.contact}: {EMAIL}</a>
        <button type="button" onClick={() => onNavigate(deletion ? 'legal/privacy' : 'legal/account-deletion')} className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:underline">{page.related}<ArrowRight size={16} /></button>
      </div>
    </div>
  </main>;
}
