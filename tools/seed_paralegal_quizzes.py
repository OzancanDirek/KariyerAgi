"""Build the bilingual introductory quiz banks for the Paralegal role."""

import json
from pathlib import Path


def pair(tr, en):
    return {"tr": tr, "en": en}


def question(code, prompt_tr, prompt_en, choices_tr, choices_en, answer, why_tr, why_en):
    return {
        "id": code,
        "prompt": pair(prompt_tr, prompt_en),
        "options": [pair(tr, en) for tr, en in zip(choices_tr, choices_en)],
        "answer": answer,
        "explanation": pair(why_tr, why_en),
    }


def section(code, title_tr, title_en, lesson_tr, lesson_en, questions):
    return {
        "id": code,
        "title": pair(title_tr, title_en),
        "questionsPerAttempt": 5,
        "lesson": [{"text": pair(lesson_tr, lesson_en)}],
        "questions": [question(f"{code}-{index:02}", *values) for index, values in enumerate(questions, 1)],
    }


# Questions teach general office practice. They do not provide legal advice or
# claim that a specific deadline or filing rule applies in every jurisdiction.
BANKS = [
    (
        "case-file-management", "Dava dosyası yönetimi", "Dava dosyası yönetimi", "Case file management",
        [
            section("intake", "Dosya açma ve düzen", "Intake and organization",
                "Bir dava dosyasında müvekkil ve karşı taraf bilgilerini, yetki belgelerini, gelen-giden yazışmaları, delilleri ve işlem geçmişini ayrı başlıklarda düzenle. Her belgeye açıklayıcı ad, tarih, kaynak ve sürüm bilgisi ekle. Kaynağı belirsiz veya okunamayan belgeyi doğrulanmış kayıt gibi sunma; sorumlu avukata bildir. Erişimi görev gereği ihtiyaç duyan kişilerle sınırla.",
                "Organize client and opposing-party details, authorization documents, correspondence, evidence and action history under separate headings. Give every document a descriptive name, date, source and version. Do not present an unreadable or unverified document as a confirmed record; flag it to the responsible lawyer. Limit access to people who need it for their work.",
                [
                    ("Yeni gelen belge için en yararlı kayıt hangisidir?", "Which record is most useful for a newly received document?",
                     ["Yalnızca dosya adı", "Tarih, kaynak, açıklama ve sürüm", "Sadece gönderenin adı", "Belgesiz sözlü not"],
                     ["File name only", "Date, source, description and version", "Sender name only", "An undocumented verbal note"], 1,
                     "Bu bilgiler belgenin kökenini ve güncel sürümünü izlemeyi sağlar.", "These details help track the document's origin and current version."),
                    ("Okunamayan bir delil geldiğinde ilk adım nedir?", "What is the first step when evidence is unreadable?",
                     ["Eksik kısmı tahmin etmek", "Dosyadan sessizce silmek", "Sorunu kaydedip sorumlu avukata bildirmek", "Karşı tarafa göndermek"],
                     ["Guess the missing part", "Delete it silently", "Record the issue and alert the responsible lawyer", "Send it to the other party"], 2,
                     "Belgenin içeriği tahmin edilmemeli; doğrulama için işaretlenmelidir.", "Do not guess the contents; flag the document for verification."),
                    ("Dosyadaki bir belgeye erişim kime verilmelidir?", "Who should have access to a document in the case file?",
                     ["Tüm ofise", "Herkese açık bağlantıyla", "Yalnızca iş gereği ihtiyacı olan yetkili kişilere", "Belgeyi isteyen herkese"],
                     ["The entire office", "Anyone with a public link", "Authorized people who need it for their work", "Anyone who asks"], 2,
                     "Görev temelli erişim gizliliği korumaya yardımcı olur.", "Need-based access helps protect confidentiality."),
                    ("Aynı belgenin iki farklı sürümü varsa ne yapılır?", "What should happen when two versions of a document exist?",
                     ["Eskisini iz bırakmadan silmek", "Sürümleri tarih ve değişiklik bilgisiyle ayırmak", "İkisini aynı adla kaydetmek", "Rastgele birini kullanmak"],
                     ["Delete the old one without a trace", "Distinguish versions by date and changes", "Save both under the same name", "Choose one at random"], 1,
                     "Sürüm izi yanlış belgenin kullanılmasını önler.", "Version history reduces the chance of using the wrong document."),
                    ("Gelen yazışma dosyada nasıl izlenir?", "How should incoming correspondence be tracked?",
                     ["Yalnızca e-posta kutusunda bırakılır", "Tarih, gönderen ve ilişkili işlemle kaydedilir", "Sadece kağıda basılır", "Başlıksız eklenir"],
                     ["Leave it only in the inbox", "Record its date, sender and related action", "Only print it", "Add it without a title"], 1,
                     "Yazışmanın ne zaman ve hangi işlemle ilgili geldiği izlenebilir olmalıdır.", "Its date and connection to the matter should be traceable."),
                ]),
            section("tracking", "Takip ve kontrol", "Tracking and review",
                "Dosya için işlem listesi tut; her işin sorumlusunu, durumunu ve kontrol tarihini belirt. Tebligat, duruşma veya başvuru gibi tarihler görüldüğünde süreyi otomatik varsayma: ilgili belgeyi ve geçerli usulü avukatla teyit et. Tamamlanan işlemin kanıtını dosyaya bağla. Düzenli kontrol listesi, eksik belge veya bekleyen onayı görünür kılar.",
                "Keep an action list with an owner, status and review date for each item. When a service notice, hearing or filing date appears, do not assume a deadline: confirm the document and applicable procedure with the lawyer. Link evidence of completion to the file. A review checklist makes missing documents and pending approvals visible.",
                [
                    ("Bir işlem listesinde hangi bilgi birlikte bulunmalıdır?", "Which details belong together in an action list?",
                     ["Yalnızca görev adı", "Görev, sorumlu, durum ve kontrol tarihi", "Sadece renk etiketi", "Yalnızca müvekkil adı"],
                     ["Task name only", "Task, owner, status and review date", "Color label only", "Client name only"], 1,
                     "Bu alanlar işin kimin takibinde ve hangi aşamada olduğunu gösterir.", "These fields show who owns the task and where it stands."),
                    ("Bir tebligatta tarih göründüğünde güvenli yaklaşım hangisidir?", "What is the safe approach when a service notice shows a date?",
                     ["Her dosyada aynı süreyi uygulamak", "Süreyi internetten tahmin etmek", "Belgeyi ve uygulanacak süreyi sorumlu avukatla teyit etmek", "Tarihi görmezden gelmek"],
                     ["Apply the same period to every file", "Guess the period online", "Confirm the document and applicable deadline with the lawyer", "Ignore the date"], 2,
                     "Süreler işleme ve usule göre değişebilir; yetkili incelemesi gerekir.", "Deadlines can vary by action and procedure; an authorized review is needed."),
                    ("Tamamlanan bir iş için en iyi kanıt nedir?", "What is the best evidence that an action was completed?",
                     ["Sözlü hatırlama", "Tarihli gönderim veya alındı kaydı", "Boş kontrol kutusu", "Tahmini not"],
                     ["A verbal recollection", "A dated submission or receipt record", "An empty checkbox", "An estimated note"], 1,
                     "Tarihli kayıt işlemin gerçekleştiğini denetlenebilir kılar.", "A dated record makes completion verifiable."),
                    ("Bekleyen onay nasıl görünür tutulur?", "How should a pending approval remain visible?",
                     ["Tamamlandı işaretlenerek", "Sorumlu ve takip tarihiyle açık durumda tutularak", "Listeden kaldırılarak", "Yeni dosya açılarak"],
                     ["Mark it complete", "Keep it open with an owner and follow-up date", "Remove it from the list", "Open another file"], 1,
                     "Onay gelmeden işlem tamamlanmış sayılmaz.", "An action is not complete before approval arrives."),
                    ("Dosya kontrol listesi en çok neye yarar?", "What is a case-file checklist most useful for?",
                     ["Hukuki sonucu garanti etmek", "Eksik belge ve bekleyen işlemleri fark etmek", "Avukatın kararını otomatik vermek", "Belgeleri herkese açmak"],
                     ["Guaranteeing a legal outcome", "Spotting missing documents and pending actions", "Making the lawyer's decision automatically", "Making documents public"], 1,
                     "Kontrol listesi süreç takibini destekler; hukuki değerlendirme yerine geçmez.", "A checklist supports tracking; it does not replace legal judgment."),
                ]),
        ],
    ),
    (
        "legal-correspondence", "Hukuki yazışma", "Hukuki yazışma", "Legal correspondence",
        [
            section("drafting", "Taslak hazırlama", "Preparing a draft",
                "Hukuki yazışmada muhatabı, amacı ve istenen işlemi açık belirt. Olayları kronolojik ve doğrulanabilir şekilde özetle; iddia ile belgelenmiş olguyu ayır. İsim, dosya numarası, tarih ve ekleri kaynak belgelerle karşılaştır. Asistanın hazırladığı taslak, yetkili avukatın kontrol ve onayından sonra gönderilir.",
                "State the recipient, purpose and requested action clearly. Summarize events in chronological, verifiable order and separate allegations from documented facts. Compare names, case numbers, dates and attachments against source documents. A draft prepared by an assistant is sent only after review and approval by the authorized lawyer.",
                [
                    ("Bir yazışmanın girişinde en önemli bilgiler hangileridir?", "Which details matter most at the start of a letter?",
                     ["Muhatap, konu ve amaç", "Yalnızca uzun alıntılar", "Kişisel yorumlar", "Belirsiz bir başlık"],
                     ["Recipient, subject and purpose", "Only long quotations", "Personal opinions", "A vague heading"], 0,
                     "Okuyucu yazının kime, hangi konuda ve neden gönderildiğini anlamalıdır.", "The reader should understand who it is for, what it concerns and why it was sent."),
                    ("Doğrulanmamış bir bilgi taslakta nasıl gösterilir?", "How should unverified information appear in a draft?",
                     ["Kesin olgu gibi", "Kaynağı ve doğrulama ihtiyacı belirtilerek", "Hiç kaynak olmadan", "Belge numarası uydurularak"],
                     ["As a confirmed fact", "With its source and need for verification noted", "Without any source", "With a fabricated document number"], 1,
                     "İddia ile doğrulanmış olgu ayrılmalıdır.", "An allegation must be distinguished from a verified fact."),
                    ("Taslakta tarih ve dosya numarası nasıl kontrol edilir?", "How should dates and case numbers be checked?",
                     ["Hafızadan yazılır", "Kaynak belgelerle karşılaştırılır", "Önceki dosyadan kopyalanır", "Tahmin edilir"],
                     ["Write them from memory", "Compare them with source documents", "Copy them from another case", "Guess them"], 1,
                     "Kimlik ve dosya bilgileri kaynak kayıtlarla teyit edilmelidir.", "Identifying and case details should be checked against source records."),
                    ("Asistanın yazdığı taslak ne zaman gönderilir?", "When may an assistant's draft be sent?",
                     ["Yazıldığı anda", "Yetkili avukat inceleyip onayladıktan sonra", "Ekler olmadan", "Herhangi bir çalışan okuyunca"],
                     ["Immediately after drafting", "After the authorized lawyer reviews and approves it", "Without attachments", "After any employee reads it"], 1,
                     "Gönderim öncesi yetkili inceleme gerekir.", "Authorized review is required before sending."),
                    ("Olayları anlatırken hangi sıralama takip etmeyi kolaylaştırır?", "Which ordering makes events easier to follow?",
                     ["Rastgele", "Kronolojik", "En uzun belgeden başlayarak", "Alfabetik"],
                     ["Random", "Chronological", "Starting with the longest document", "Alphabetical"], 1,
                     "Kronolojik anlatım olay akışını görünür kılar.", "A chronological account makes the sequence of events clear."),
                ]),
            section("sending", "Son kontrol ve gönderim", "Final review and sending",
                "Gönderimden önce muhatap adresini, ek listesini, belge sürümünü ve gizlilik düzeyini kontrol et. Eklerin gerçekten eklendiğini ve dosya adlarının doğru olduğunu doğrula. Onay ve gönderim kayıtlarını sakla; yanlış alıcı veya yanlış ek fark edilirse süreci durdurup sorumlu kişiye bildir. Yazışmanın hukuki içeriğini değiştiren son dakika düzenlemelerini yeniden onaya gönder.",
                "Before sending, check the recipient address, attachment list, document version and confidentiality level. Verify that the intended files are actually attached and correctly named. Keep approval and dispatch records; if a wrong recipient or attachment is spotted, stop and notify the responsible person. Submit last-minute changes to legal substance for renewed approval.",
                [
                    ("Gönderim öncesi hangi kontrol gerekir?", "Which check is needed before dispatch?",
                     ["Alıcı, ekler ve sürüm", "Yalnızca yazı tipi", "Sadece e-posta konusu", "Hiçbiri"],
                     ["Recipient, attachments and version", "Font only", "Email subject only", "None"], 0,
                     "Yanlış alıcı, eksik ek ve eski sürüm önemli hatalara yol açabilir.", "A wrong recipient, missing attachment or outdated version can cause serious errors."),
                    ("Yanlış alıcı fark edilirse ne yapılır?", "What should you do if the recipient is wrong?",
                     ["Yine de gönder", "Gönderimi durdur ve sorumluya bildir", "Alıcıyı gizle", "Sonra düzelt"],
                     ["Send anyway", "Stop the send and notify the responsible person", "Hide the recipient", "Correct it later"], 1,
                     "Gönderim durdurularak olası gizlilik ihlali önlenebilir.", "Stopping dispatch can prevent a confidentiality incident."),
                    ("Onaydan sonra içeriğin esası değişirse ne gerekir?", "What is needed if the substance changes after approval?",
                     ["Eski onay yeter", "Yeniden yetkili onayı", "Sadece dosya adını değiştirmek", "Değişikliği gizlemek"],
                     ["The old approval is enough", "Renewed authorized approval", "Only rename the file", "Conceal the change"], 1,
                     "Esaslı değişiklik önceki onayın kapsamını aşabilir.", "A material change can exceed the scope of the earlier approval."),
                    ("Gönderim kaydı neden saklanır?", "Why keep a dispatch record?",
                     ["Yazıyı uzatmak için", "Ne zaman, neyin ve kime gönderildiğini izlemek için", "Ekleri silmek için", "Şifreleri paylaşmak için"],
                     ["To lengthen the letter", "To track what was sent, when and to whom", "To delete attachments", "To share passwords"], 1,
                     "İzlenebilirlik için tarihli gönderim kaydı gerekir.", "A dated dispatch record supports traceability."),
                    ("Ek listesi yazıda varsa ne doğrulanır?", "What should be verified when a letter lists attachments?",
                     ["Eklerin gerçekten eklendiği", "Yalnızca liste numarası", "Eklerin herkesle paylaşıldığı", "Eklerin başka dosyadan olduğu"],
                     ["That the files are actually attached", "Only the list number", "That files are shared with everyone", "That files belong to another case"], 0,
                     "Liste ile gönderilen dosyalar aynı olmalıdır.", "The list and the files sent must match."),
                ]),
        ],
    ),
    (
        "legislation-research", "Mevzuat araştırması", "Mevzuat araştırması", "Legislation research",
        [
            section("sources", "Kaynak bulma", "Finding sources",
                "Araştırma sorusunu konu, tarih aralığı ve yargı alanıyla sınırla. Önce resmî yayımları ve yetkili kurum kaynaklarını kontrol et; üçüncü taraf özetleri yön bulmak için kullan, nihai metin yerine koyma. Düzenlemenin adını, numarasını, yayım tarihini ve erişim bağlantısını kaydet. Bir metnin güncel olup olmadığını, değişiklik ve yürürlük bilgileriyle ayrıca doğrula.",
                "Define the research question by subject, period and jurisdiction. Check official publications and competent authority sources first; third-party summaries can guide a search but do not replace the source text. Record the instrument's title, number, publication date and link. Verify whether a text is current by checking amendments and effective-date information.",
                [
                    ("Mevzuat araştırmasına başlarken ne netleştirilir?", "What should be clarified before researching legislation?",
                     ["Konu, dönem ve yargı alanı", "Yalnızca arama motoru", "Dosya rengi", "Rastgele anahtar kelime"],
                     ["Subject, period and jurisdiction", "Only the search engine", "Folder color", "A random keyword"], 0,
                     "Kapsam belirlemek yanlış metne dayanma riskini azaltır.", "Defining scope reduces the risk of relying on the wrong text."),
                    ("Nihai metin için hangi kaynak tercih edilir?", "Which source is preferred for the authoritative text?",
                     ["Kaynağı belirsiz blog", "Resmî yayım veya yetkili kurum kaynağı", "Sosyal medya özeti", "Başlıksız ekran görüntüsü"],
                     ["An unattributed blog", "Official publication or competent authority source", "Social-media summary", "An untitled screenshot"], 1,
                     "Resmî kaynak metnin kökenini ve sürümünü doğrulamaya yardımcı olur.", "Official sources help verify the text's origin and version."),
                    ("Üçüncü taraf özeti nasıl kullanılmalıdır?", "How should a third-party summary be used?",
                     ["Nihai hüküm gibi", "Kaynağa ulaşmak için ipucu olarak", "Tarih kontrolü olmadan", "Resmî metnin yerine"],
                     ["As the final rule", "As a lead to the source", "Without checking dates", "Instead of the official text"], 1,
                     "Özet yönlendirebilir; dayanak metin ayrıca kontrol edilmelidir.", "A summary may guide you; the underlying text needs separate verification."),
                    ("Araştırma notunda hangi künye olmalıdır?", "Which citation details belong in a research note?",
                     ["Ad, numara, yayım tarihi ve bağlantı", "Yalnızca kısa ad", "Sadece arama terimi", "Kişisel yorum"],
                     ["Title, number, publication date and link", "Short title only", "Search term only", "Personal opinion"], 0,
                     "Künye, kaynağın yeniden bulunmasını ve doğrulanmasını sağlar.", "Citation details allow the source to be found and checked again."),
                    ("Metnin güncelliği nasıl kontrol edilir?", "How can the text's currency be checked?",
                     ["İlk arama sonucuna bakarak", "Değişiklik ve yürürlük bilgilerini inceleyerek", "Dosya adından çıkararak", "Sadece özet okuyarak"],
                     ["By trusting the first search result", "By checking amendments and effective dates", "By inferring it from the file name", "By reading only a summary"], 1,
                     "Yayımdan sonra metin değişmiş veya farklı tarihte yürürlüğe girmiş olabilir.", "The text may have changed after publication or taken effect on another date."),
                ]),
            section("reporting", "Bulguları aktarma", "Reporting findings",
                "Bulduğun kaynakları tarihli kısa bir araştırma notunda birleştir. Her bulgu için dayanak metni ve ilgili maddeyi göster; yorumunu alıntıdan ayır. Çelişen veya belirsiz kaynakları saklama, ayrıca işaretle. Uygulanacak hukuki sonucun değerlendirmesi sorumlu avukata aittir. Araştırmayı teslim etmeden önce bağlantıların çalıştığını ve kaydedilen metnin doğru sürüm olduğunu kontrol et.",
                "Combine sources into a short, dated research note. Cite the underlying text and relevant provision for each finding; distinguish your interpretation from a quotation. Flag conflicting or unclear sources rather than hiding them. The responsible lawyer evaluates the legal conclusion. Before handing over the research, check that links work and the saved text is the correct version.",
                [
                    ("Bir bulgu araştırma notunda nasıl desteklenir?", "How should a finding be supported in a research note?",
                     ["Kaynak ve ilgili maddeyle", "Yalnızca kişisel görüşle", "Tarihsiz ekran görüntüsüyle", "Belirsiz alıntıyla"],
                     ["With the source and relevant provision", "With personal opinion only", "With an undated screenshot", "With a vague quotation"], 0,
                     "Dayanak gösterilmesi bulgunun denetlenmesini sağlar.", "A cited source makes the finding reviewable."),
                    ("İki kaynak çelişirse ne yapılır?", "What should be done when two sources conflict?",
                     ["Birini sessizce silmek", "Çelişkiyi işaretleyip yetkili incelemesine sunmak", "İkisini de doğru ilan etmek", "Tarihleri kaldırmak"],
                     ["Silently delete one", "Flag the conflict for authorized review", "Declare both correct", "Remove the dates"], 1,
                     "Belirsizlik görünür tutulmalı, değerlendirme yetkili kişiye bırakılmalıdır.", "Keep uncertainty visible and leave evaluation to the authorized person."),
                    ("Alıntı ile yorum nasıl ayrılır?", "How should a quotation be distinguished from interpretation?",
                     ["Aynı cümlede kaynaksız birleştirilir", "Alıntı işaretlenir, yorum ayrı yazılır", "Alıntı değiştirilir", "Yorum kaynak diye sunulur"],
                     ["Merge them without a source", "Mark the quotation and write the interpretation separately", "Alter the quotation", "Present opinion as a source"], 1,
                     "Okuyucu metnin ne dediğiyle not yazarının değerlendirmesini ayırabilmelidir.", "Readers should be able to separate the text from the writer's assessment."),
                    ("Hukuki sonuca kim karar verir?", "Who determines the legal conclusion?",
                     ["Araştırma notunu hazırlayan asistan tek başına", "Sorumlu avukat", "Arama motoru", "Dosya adı"],
                     ["The assistant who wrote the note alone", "The responsible lawyer", "A search engine", "The file name"], 1,
                     "Asistan kaynakları derler; hukuki değerlendirme yetkili avukata aittir.", "The assistant compiles sources; legal judgment belongs to the authorized lawyer."),
                    ("Teslim öncesi son kontrol hangisidir?", "Which final check should be made before handover?",
                     ["Bağlantılar ve metin sürümü", "Yalnızca sayfa rengi", "Sadece not uzunluğu", "Kontrol yapmamak"],
                     ["Links and text version", "Page color only", "Length of the note only", "No check"], 0,
                     "Çalışan bağlantı ve doğru sürüm, araştırmanın tekrar doğrulanmasını sağlar.", "A working link and correct version allow the research to be checked again."),
                ]),
        ],
    ),
]


def main():
    target = Path(__file__).resolve().parents[1] / "apps/api/Content/quiz"
    for code, skill, title_tr, title_en, sections in BANKS:
        bank = {
            "id": code, "version": 1, "skillName": skill,
            "title": pair(title_tr, title_en), "published": True,
            "sections": sections,
        }
        assert len(sections) == 2 and all(len(item["questions"]) == 5 for item in sections)
        (target / f"{code}.json").write_text(json.dumps(bank, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
