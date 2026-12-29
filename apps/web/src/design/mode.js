// Yeni tasarım giriş ekranlarında ve aday sayfalarında geçerlidir. İşveren ve yönetici ekranları eski görünümünde kalır.
// Ortak bileşenler (pencere, dil düğmesi) hangi görünümü çizeceğini buradan öğrenir.
const root = document.documentElement;
export const candidateDesign = () => root.classList.contains('px');
export const setCandidateDesign = (on) => { root.classList.toggle('px', on); };
