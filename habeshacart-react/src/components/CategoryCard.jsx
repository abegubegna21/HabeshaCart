import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import MediaFrame from './MediaFrame.jsx';

export default function CategoryCard({ category, count = 0 }) {
  return (
    <Link to={`/shop?category=${encodeURIComponent(category.slug)}`} className="category-card">
      <MediaFrame
        image={category.image}
        alt={category.name}
        label={category.name}
        iconName={category.icon}
        frameClass="media-frame--landscape"
        imageFit={category.imageFit || 'cover'}
        hint={`${count} curated items`}
      />
      <div className="category-card__body">
        <div>
          <h3 className="category-card__title">{category.name}</h3>
          <p className="category-card__count">{count} products</p>
        </div>
        <span className="category-card__arrow">
          <Icon name="arrowRight" size={15} />
        </span>
      </div>
    </Link>
  );
}
