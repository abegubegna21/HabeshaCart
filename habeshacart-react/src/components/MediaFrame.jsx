import { useEffect, useState } from 'react';
import { resolveAssetUrl } from '../utils/format.js';
import Icon from './Icon.jsx';

export default function MediaFrame({
  image,
  alt,
  label = 'Marketplace Item',
  iconName = 'package',
  frameClass = '',
  imageFit = 'cover',
  hint = 'Curated Marketplace Item',
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [image]);

  const safeAlt = alt || label || 'HabeshaCart item';
  const fitClass = imageFit === 'contain' ? 'media-frame--contain' : '';

  const placeholder = (
    <div className="media-placeholder">
      <div className="media-placeholder__icon">
        <Icon name={iconName} size={22} />
      </div>
      <span className="media-placeholder__label">{label}</span>
      {hint ? <span className="media-placeholder__hint">{hint}</span> : null}
    </div>
  );

  if (!image || failed) {
    return <div className={`media-frame ${frameClass} ${fitClass}`.trim()}>{placeholder}</div>;
  }

  return (
    <div className={`media-frame ${frameClass} ${fitClass}`.trim()}>
      <img
        src={resolveAssetUrl(image)}
        alt={safeAlt}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
