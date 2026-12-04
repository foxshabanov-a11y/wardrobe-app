export type ClothingType = 'top' | 'bottom' | 'dress' | 'outerwear' | 'shoes' | 'accessories';
export type Season = 'summer' | 'demiseason' | 'winter' | 'all';

export interface ClothingItem {
  id: string;
  imageUrl: string;
  publicId: string;
  type: ClothingType;
  color: string;
  season: Season;
  createdAt: Date;
}

export const CLOTHING_TYPES: { id: ClothingType; name: string; icon: string }[] = [
  { id: 'top', name: 'Верх', icon: '👕' },
  { id: 'bottom', name: 'Низ', icon: '👖' },
  { id: 'dress', name: 'Платье', icon: '👗' },
  { id: 'outerwear', name: 'Верхняя', icon: '🧥' },
  { id: 'shoes', name: 'Обувь', icon: '👟' },
  { id: 'accessories', name: 'Аксессуары', icon: '👜' },
];

export const SEASONS: { id: Season; name: string; icon: string }[] = [
  { id: 'summer', name: 'Лето', icon: '☀️' },
  { id: 'demiseason', name: 'Демисезон', icon: '🍂' },
  { id: 'winter', name: 'Зима', icon: '❄️' },
  { id: 'all', name: 'Всесезон', icon: '🔄' },
];

export const COLORS = [
  { name: 'Белый', hex: '#FFFFFF' },
  { name: 'Чёрный', hex: '#000000' },
  { name: 'Серый', hex: '#808080' },
  { name: 'Красный', hex: '#E74C3C' },
  { name: 'Синий', hex: '#3498DB' },
  { name: 'Зелёный', hex: '#27AE60' },
  { name: 'Жёлтый', hex: '#F1C40F' },
  { name: 'Оранжевый', hex: '#E67E22' },
  { name: 'Розовый', hex: '#FF69B4' },
  { name: 'Фиолетовый', hex: '#9B59B6' },
  { name: 'Коричневый', hex: '#8B4513' },
  { name: 'Бежевый', hex: '#D2B48C' },
];
