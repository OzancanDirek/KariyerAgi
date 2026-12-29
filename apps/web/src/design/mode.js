// Yeni tasarım giriş ekranlarında, aday ve işveren sayfalarında geçerlidir. Yönetici ekranları eski görünümünde kalır.
// Ortak bileşenler (pencere, dil düğmesi) hangi görünümü çizeceğini buradan öğrenir.
const root = document.documentElement;
export const newDesign = () => root.classList.contains('px');
export const setNewDesign = (on) => { root.classList.toggle('px', on); };
