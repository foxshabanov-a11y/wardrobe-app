import { COLORS } from '@/types';

/**
 * Определяет доминирующий цвет на фото.
 * Берёт пиксели из центральной области (где обычно вещь),
 * считает средний цвет и находит ближайший из палитры.
 */
export const extractDominantColor = (file: File): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        resolve('#000000');
        return;
      }

      // Размер canvas — небольшой, для скорости
      const maxSize = 100;
      const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);

      // Берём только центральную часть (60% площади) — там обычно вещь
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const sampleWidth = canvas.width * 0.6;
      const sampleHeight = canvas.height * 0.6;
      const startX = centerX - sampleWidth / 2;
      const startY = centerY - sampleHeight / 2;

      const imageData = ctx.getImageData(startX, startY, sampleWidth, sampleHeight);
      const data = imageData.data;

      // Считаем средний цвет, игнорируя очень светлые и очень тёмные пиксели (фон)
      let r = 0, g = 0, b = 0, count = 0;
      for (let i = 0; i < data.length; i += 4) {
        const pr = data[i];
        const pg = data[i + 1];
        const pb = data[i + 2];
        const brightness = (pr + pg + pb) / 3;

        // Игнорируем почти белые и почти чёрные пиксели (обычно фон)
        if (brightness > 20 && brightness < 235) {
          r += pr;
          g += pg;
          b += pb;
          count++;
        }
      }

      if (count === 0) {
        resolve('#000000');
        return;
      }

      r = Math.round(r / count);
      g = Math.round(g / count);
      b = Math.round(b / count);

      // Находим ближайший цвет из палитры
      let closestColor = COLORS[0].hex;
      let minDistance = Infinity;

      for (const c of COLORS) {
        const hex = c.hex.replace('#', '');
        const cr = parseInt(hex.substring(0, 2), 16);
        const cg = parseInt(hex.substring(2, 4), 16);
        const cb = parseInt(hex.substring(4, 6), 16);

        // Евклидово расстояние в RGB
        const distance = Math.sqrt(
          Math.pow(r - cr, 2) + Math.pow(g - cg, 2) + Math.pow(b - cb, 2)
        );

        if (distance < minDistance) {
          minDistance = distance;
          closestColor = c.hex;
        }
      }

      resolve(closestColor);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve('#000000');
    };

    img.src = url;
  });
};
