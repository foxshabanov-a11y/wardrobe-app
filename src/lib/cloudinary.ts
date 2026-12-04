const CLOUD_NAME = 'ghuoad0a'; // Твой Cloud Name
const UPLOAD_PRESET = 'wardrobe_preset'; // Имя твоего Unsigned пресета

export const uploadImage = async (file: File): Promise<{ secure_url: string; public_id: string }> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', UPLOAD_PRESET);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!response.ok) {
    throw new Error('Ошибка загрузки фото');
  }

  const data = await response.json();
  return {
    secure_url: data.secure_url,
    public_id: data.public_id,
  };
};
