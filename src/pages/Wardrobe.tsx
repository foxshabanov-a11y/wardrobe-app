import { useEffect, useState, useRef, useMemo } from 'react';
import { db } from '@/lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { uploadImage } from '@/lib/cloudinary';
import { ClothingItem, ClothingType, Season, CLOTHING_TYPES, SEASONS, COLORS } from '@/types';
import { Trash2, Loader2, Search, X } from 'lucide-react';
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
  
  // Фильтры
  const [filterType, setFilterType] = useState<ClothingType | 'all'>('all');
  const [filterSeason, setFilterSeason] = useState<Season | 'all'>('all');
  const [filterColor, setFilterColor] = useState<string | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  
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

  // Фильтрация
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      if (filterType !== 'all' && item.type !== filterType) return false;
      if (filterSeason !== 'all' && item.season !== filterSeason) return false;
      if (filterColor !== 'all' && item.color !== filterColor) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const typeInfo = CLOTHING_TYPES.find(ct => ct.id === item.type);
        const seasonInfo = SEASONS.find(s => s.id === item.season);
        const colorInfo = COLORS.find(c => c.hex === item.color);
        const searchable = [
          typeInfo?.name,
          seasonInfo?.name,
          colorInfo?.name,
          item.type,
          item.season,
          item.color
        ].join(' ').toLowerCase();
        if (!searchable.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterType, filterSeason, filterColor, searchQuery]);

  const hasActiveFilters = filterType !== 'all' || filterSeason !== 'all' || filterColor !== 'all' || searchQuery.trim();

  const resetFilters = () => {
    setFilterType('all');
    setFilterSeason('all');
    setFilterColor('all');
    setSearchQuery('');
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);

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
  const getColorName = (hex: string) => COLORS.find(c => c.hex === hex)?.name || '';

  return (
    <div style={{ padding: '20px 16px 100px 16px', minHeight: '100vh', background: '#1a1a1f' }}>
      {/* Заголовок */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 300, color: '#c9a0a0', margin: 0, fontFamily: 'serif' }}>Мой гардероб</h1>
          <p style={{ fontSize: '12px', color: '#888', margin: '4px 0 0 0' }}>
            {hasActiveFilters 
              ? `Найдено ${filteredItems.length} из ${items.length}` 
              : `${items.length} вещей`}
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          style={{ width: '44px', height: '44px', borderRadius: '22px', background: '#8b2635', border: 'none', color: 'white', fontSize: '24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          +
        </button>
      </div>

      {/* Поиск */}
      <div style={{ position: 'relative', marginBottom: '12px' }}>
        <Search size={18} color="#888" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Поиск по типу, цвету, сезону..."
          style={{
            width: '100%',
            padding: '12px 12px 12px 40px',
            borderRadius: '12px',
            background: '#24242a',
            border: '1px solid #333',
            color: 'white',
            fontSize: '14px',
            boxSizing: 'border-box',
            outline: 'none',
          }}
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#888', cursor: 'pointer', padding: '4px' }}
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Кнопка фильтров */}
      <button
        onClick={() => setShowFilters(!showFilters)}
        style={{
          width: '100%',
          padding: '10px',
          borderRadius: '12px',
          background: hasActiveFilters ? 'rgba(139, 38, 53, 0.2)' : '#24242a',
          border: hasActiveFilters ? '1px solid #8b2635' : '1px solid #333',
          color: hasActiveFilters ? '#c9a0a0' : '#888',
          fontSize: '13px',
          cursor: 'pointer',
          marginBottom: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
        }}
      >
        ⚙️ Фильтры
        {hasActiveFilters && (
          <span style={{ fontSize: '11px', color: '#c9a0a0' }}>(активны)</span>
        )}
      </button>

      {/* Панель фильтров */}
      {showFilters && (
        <div style={{ background: '#24242a', borderRadius: '12px', padding: '14px', marginBottom: '16px', border: '1px solid #333' }}>
          {/* Тип */}
          <div style={{ marginBottom: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', color: '#888', textTransform: 'uppercase', letterSpacing: '1px' }}>Тип</span>
              {filterType !== 'all' && (
                <button onClick={() => setFilterType('all')} style={{ background: 'none', border: 'none', color: '#c9a0a0', fontSize: '11px', cursor: 'pointer' }}>Сбросить</button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}>
              <button
                onClick={() => setFilterType('all')}
                style={{
                  padding: '8px 14px',
                  borderRadius: '20px',
                  background: filterType === 'all' ? '#8b2635' : '#1a1a1f',
                  border: filterType === 'all' ? 'none' : '1px solid #333',
                  color: filterType === 'all' ? 'white' : '#ccc',
                  fontSize: '12px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                Все
              </button>
              {CLOTHING_TYPES.map(ct => (
                <button
                  key={ct.id}
                  onClick={() => setFilterType(ct.id)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '20px',
                    background: filterType === ct.id ? '#8b2635' : '#1a1a1f',
                    border: filterType === ct.id ? 'none' : '1px solid #333',
                    color: filterType === ct.id ? 'white' : '#ccc',
                    fontSize: '12px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {ct.icon} {ct.name}
                </button>
              ))}
            </div>
          </div>

          {/* Сезон */}
          <div style={{ marginBottom: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', color: '#888', textTransform: 'uppercase', letterSpacing: '1px' }}>Сезон</span>
              {filterSeason !== 'all' && (
                <button onClick={() => setFilterSeason('all')} style={{ background: 'none', border: 'none', color: '#c9a0a0', fontSize: '11px', cursor: 'pointer' }}>Сбросить</button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}>
              <button
                onClick={() => setFilterSeason('all')}
                style={{
                  padding: '8px 14px',
                  borderRadius: '20px',
                  background: filterSeason === 'all' ? '#8b2635' : '#1a1a1f',
                  border: filterSeason === 'all' ? 'none' : '1px solid #333',
                  color: filterSeason === 'all' ? 'white' : '#ccc',
                  fontSize: '12px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                Все
              </button>
              {SEASONS.map(s => (
                <button
                  key={s.id}
                  onClick={() => setFilterSeason(s.id)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '20px',
                    background: filterSeason === s.id ? '#8b2635' : '#1a1a1f',
                    border: filterSeason === s.id ? 'none' : '1px solid #333',
                    color: filterSeason === s.id ? 'white' : '#ccc',
                    fontSize: '12px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {s.icon} {s.name}
                </button>
              ))}
            </div>
          </div>

          {/* Цвет */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', color: '#888', textTransform: 'uppercase', letterSpacing: '1px' }}>Цвет</span>
              {filterColor !== 'all' && (
                <button onClick={() => setFilterColor('all')} style={{ background: 'none', border: 'none', color: '#c9a0a0', fontSize: '11px', cursor: 'pointer' }}>Сбросить</button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px', alignItems: 'center' }}>
              <button
                onClick={() => setFilterColor('all')}
                style={{
                  padding: '8px 14px',
                  borderRadius: '20px',
                  background: filterColor === 'all' ? '#8b2635' : '#1a1a1f',
                  border: filterColor === 'all' ? 'none' : '1px solid #333',
                  color: filterColor === 'all' ? 'white' : '#ccc',
                  fontSize: '12px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                Все
              </button>
              {COLORS.map(c => (
                <button
                  key={c.hex}
                  onClick={() => setFilterColor(c.hex)}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: c.hex,
                    border: filterColor === c.hex ? '3px solid #c9a0a0' : '2px solid #333',
                    cursor: 'pointer',
                    flexShrink: 0,
                    boxShadow: filterColor === c.hex ? '0 0 10px rgba(201, 160, 160, 0.5)' : 'none',
                  }}
                  title={c.name}
                />
              ))}
            </div>
          </div>

          {/* Сбросить все */}
          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: '10px',
                background: 'transparent',
                border: '1px solid #333',
                color: '#888',
                fontSize: '12px',
                cursor: 'pointer',
                marginTop: '12px',
              }}
            >
              Сбросить все фильтры
            </button>
          )}
        </div>
      )}

      {/* Форма добавления */}
      {showForm && (
        <div style={{ background: '#24242a', borderRadius: '12px', padding: '16px', marginBottom: '20px', border: '1px solid #333' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ color: '#c9a0a0', fontSize: '16px', fontWeight: 500 }}>Новая вещь</span>
            <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#888', fontSize: '20px', cursor: 'pointer', padding: '4px 8px' }}>✕</button>
          </div>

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

          <button
            onClick={handleAdd}
            disabled={!selectedFile || uploading}
            style={{ width: '100%', padding: '12px', borderRadius: '8px', background: '#8b2635', border: 'none', color: 'white', fontSize: '14px', fontWeight: 500, cursor: 'pointer', opacity: (!selectedFile || uploading) ? 0.5 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            {uploading ? (
              <>
                <Loader2 size={16} />
                Загрузка...
              </>
            ) : (
              'Сохранить'
            )}
          </button>
        </div>
      )}

      {/* Сетка вещей */}
      {filteredItems.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: '56px', marginBottom: '12px' }}>
            {hasActiveFilters ? '🔍' : '👗'}
          </div>
          <p style={{ color: '#888', fontSize: '14px', margin: 0 }}>
            {hasActiveFilters ? 'Ничего не найдено' : 'Гардероб пуст'}
          </p>
          <p style={{ color: '#666', fontSize: '12px', marginTop: '8px' }}>
            {hasActiveFilters ? 'Попробуй изменить фильтры' : 'Нажми + чтобы добавить первую вещь'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          {filteredItems.map((item) => {
            const typeInfo = getTypeInfo(item.type);
            const colorName = getColorName(item.color);
            const seasonInfo = SEASONS.find(s => s.id === item.season);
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
                    <span style={{ fontSize: '11px', color: '#888' }}>{colorName}</span>
                    <span style={{ fontSize: '11px', color: '#888', marginLeft: 'auto' }}>
                      {seasonInfo?.icon}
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
