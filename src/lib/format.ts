// "1500000" -> "1.500.000" (hanya untuk tampilan)
export const ribuan = (v: string) =>
  v.replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export const angkaSaja = (v: string) => v.replace(/\D/g, '');
