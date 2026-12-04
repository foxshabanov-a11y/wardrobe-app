import { useEffect, useState, useRef } from 'react';
import { db } from '@/lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { uploadImage } from '@/lib/cloudinary';
import { ClothingItem, ClothingType, Season, CLOTHING_TYPES, SEASONS, COLORS } from '@/types';
import { Plus, X, Trash2, Loader2 } from 'lucide-react';
import { extractDominantColor } from '@/lib/colorUtils';

export const Wardrobe = () => {
  const [items, setItems] = useState<ClothingItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [type, setType] = useState<ClothingType>('top');
  const [color, setColor] = useState('#000000');
  const [season, setSeason] = useState<Season>('all');
  const [detectingColor, setDetectingColor] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const q = query(collection(db, 'items'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const itemsData: ClothingItem[] = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          imageUrl: data.imageUrl,
          publicId: data.publicId,
          type: data.type,
          color: data.color,
          season: data.season,
          createdAt: data.createdAt?.toDate() || new Date(),
        };
      });
      setItems(itemsData);
    });
    return () => unsubscribe();
  }, []);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);

    // Автоопределение цвета
    setDetectingColor(true);
    try {
      const detectedColor = await extractDominantColor(file);
      setColor(detectedColor);
    } catch (error) {
      console.error('Color detection error:', error);
    } finally {
      setDetectingColor(false);
    }
  };

  const handleAdd = async () => {
    if (!selectedFile) return;
    setUploading(true);
    try {
      const result = await uploadImage(selectedFile);
      await addDoc(collection(db, 'items'), {
        imageUrl: result.secure_url,
        publicId: result.public_id,
        type,
        color,
        season,
        createdAt: new Date(),
      });
      setSelectedFile(null);
      setType('top');
      setColor('#000000');
      setSeason('all');
      setShowForm(false);
    } catch (error) {
      console.error('Error:', error);
      alert('Ошибка сохранения');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (itemId: string) => {
    if (!confirm('Удалить вещь?')) return;
    try {
      await deleteDoc(doc(db, 'items', itemId));
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const getTypeInfo = (t: ClothingType) => CLOTHING_TYPES.find(ct => ct.id === t) || CLOTHING_TYPES[0];

  return (
    <div style={{ padding: '20px 16px 100px 16px', minHeight: '100vh', background: '#1a1a1f' }}>
      {/* Заголовок */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 300, color: '#c9a0a0', margin: 0, fontFamily: 'serif' }}>Мой гардероб</h1>
          <p style={{ fontSize: '12px', color: '#888', margin: '4px 0 0 0' }}>{items.length} вещей</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          style={{ width: '44px', height: '44px', borderRadius: '22px', background: '#8b2635', border: 'none', color: 'white', fontSize: '24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          +
        </button>
      </div>

      {/* Форма добавления */}
      {showForm && (
        <div style={{ background: '#24242a', borderRadius: '12px', padding: '16px', marginBottom: '20px', border: '1px solid #333' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ color: '#c9a0a0', fontSize: '16px', fontWeight: 500 }}>Новая вещь</span>
            <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#888', fontSize: '20px', cursor: 'pointer', padding: '4px 8px' }}>✕</button>
          </div>

          {/* Загрузка фото */}
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileSelect} style={{ display: 'none' }} />
          <button
            onClick={() => fileInputRef.current?.click()}
            style={{ width: '100%', padding: '32px', borderRadius: '8px', background: '#1a1a1f', border: '2px dashed #444', color: '#888', fontSize: '14px', cursor: 'pointer', marginBottom: '12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}
          >
            {selectedFile ? (
              <>
                <span style={{ fontSize: '32px' }}>📷</span>
                <span>{selectedFile.name}</span>
              </>
            ) : (
              <>
                <span style={{ fontSize: '32px' }}>📸</span>
                <span>Сфотографируй вещь</span>
              </>
            )}
          </button>

          {/* Тип одежды */}
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '8px' }}>Тип</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
              {CLOTHING_TYPES.map(ct => (
                <button
                  key={ct.id}
                  onClick={() => setType(ct.id)}
                  style={{
                    padding: '10px 4px',
                    borderRadius: '8px',
                    background: type === ct.id ? '#8b2635' : '#1a1a1f',
                    border: type === ct.id ? 'none' : '1px solid #333',
                    color: type === ct.id ? 'white' : '#ccc',
                    fontSize: '12px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <span style={{ fontSize: '18px' }}>{ct.icon}</span>
                  <span>{ct.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Цвет */}
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#888', marginBottom: '8px' }}>
              Цвет
              {detectingColor && (
                <span style={{ fontSize: '11px', color: '#c9a0a0', fontStyle: 'italic' }}>✨ Определяю...</span>
              )}
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '8px' }}>
              {COLORS.map(c => (
                <button
                  key={c.hex}
                  onClick={() => setColor(c.hex)}
                  style={{
                    width: '100%',
                    aspectRatio: '1',
                    borderRadius: '50%',
                    background: c.hex,
                    border: color === c.hex ? '3px solid #c9a0a0' : '2px solid #333',
                    cursor: 'pointer',
                    boxShadow: color === c.hex ? '0 0 10px rgba(201, 160, 160, 0.5)' : 'none',
                  }}
                  title={c.name}
                />
              ))}
            </div>
          </div>

          {/* Сезон */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '8px' }}>Сезон</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '8px' }}>
              {SEASONS.map(s => (
                <button
                  key={s.id}
                  onClick={() => setSeason(s.id)}
                  style={{
                    padding: '10px 4px',
                    borderRadius: '8px',
                    background: season === s.id ? '#8b2635' : '#1a1a1f',
                    border: season === s.id ? 'none' : '1px solid #333',
                    color: season === s.id ? 'white' : '#ccc',
                    fontSize: '11px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <span style={{ fontSize: '18px' }}>{s.icon}</span>
                  <span>{s.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Кнопка сохранения */}
          <button
            onClick={handleAdd}
            disabled={!selectedFile || uploading}
            style={{ width: '100%', padding: '12px', borderRadius: '8px', background: '#8b2635', border: 'none', color: 'white', fontSize: '14px', fontWeight: 500, cursor: 'pointer', opacity: (!selectedFile || uploading) ? 0.5 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            {uploading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Загрузка...
              </>
            ) : (
              'Сохранить'
            )}
          </button>
        </div>
      )}

      {/* Сетка вещей */}
      {items.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: '56px', marginBottom: '12px' }}>👗</div>
          <p style={{ color: '#888', fontSize: '14px', margin: 0 }}>Гардероб пуст</p>
          <p style={{ color: '#666', fontSize: '12px', marginTop: '8px' }}>Нажми + чтобы добавить первую вещь</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          {items.map((item) => {
            const typeInfo = getTypeInfo(item.type);
            return (
              <div
                key={item.id}
                style={{ background: '#24242a', borderRadius: '12px', overflow: 'hidden', border: '1px solid #333', position: 'relative' }}
              >
                <button
                  onClick={() => handleDelete(item.id)}
                  style={{ position: 'absolute', top: '8px', right: '8px', background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: '20px', padding: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2 }}
                >
                  <Trash2 size={14} color="#ef4444" />
                </button>
                <img src={item.imageUrl} alt="" style={{ width: '100%', height: '180px', objectFit: 'cover', display: 'block' }} />
                <div style={{ padding: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <span style={{ fontSize: '16px' }}>{typeInfo.icon}</span>
                    <span style={{ fontSize: '12px', color: '#ccc' }}>{typeInfo.name}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '16px', height: '16px', borderRadius: '50%', background: item.color, border: '2px solid #333' }} />
                    <span style={{ fontSize: '11px', color: '#888' }}>
                      {SEASONS.find(s => s.id === item.season)?.icon}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
