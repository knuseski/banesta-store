import { Carousel } from 'primereact/carousel';
import { Button } from 'primereact/button';

interface BannerSlide {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  ctaText: string;
  ctaAction: () => void;
}

interface HeroBannerProps {
  onCategoryClick: (category: string) => void;
}

export function HeroBanner({ onCategoryClick }: HeroBannerProps) {
  const slides: BannerSlide[] = [
    {
      id: 1,
      title: 'Професионални системи за наводнување',
      subtitle: 'Најнови Rain Bird решенија',
      description: 'Висококвалитетни спринклери и контролери за вашата градина и имот',
      image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=1200&h=500&fit=crop',
      ctaText: 'Погледни спринклери',
      ctaAction: () => onCategoryClick('Sprinklers'),
    },
    {
      id: 2,
      title: 'Капка по капка наводнување',
      subtitle: 'Заштедете вода и време',
      description: 'Ефикасни системи за капково наводнување за земјоделство и градинарство',
      image: 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?w=1200&h=500&fit=crop',
      ctaText: 'Истражи системи',
      ctaAction: () => onCategoryClick('Drip Irrigation'),
    },
    {
      id: 3,
      title: 'Компонентии и фитинзи',
      subtitle: 'Сè што ви треба на едно место',
      description: 'Широк избор на цевки, вентили, филтри и прибор за комплетни решенија',
      image: 'https://images.unsplash.com/photo-1581092918484-8313e1b56160?w=1200&h=500&fit=crop',
      ctaText: 'Разгледај производи',
      ctaAction: () => onCategoryClick('Pipes & Fittings'),
    },
  ];

  const slideTemplate = (slide: BannerSlide) => {
    return (
      <div className="relative h-[400px] md:h-[500px] rounded-lg overflow-hidden">
        <img
          src={slide.image}
          alt={slide.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-black/30 flex items-center">
          <div className="container mx-auto px-4">
            <div className="max-w-2xl text-white">
              <p className="text-lg md:text-xl mb-2 text-cyan-300">{slide.subtitle}</p>
              <h1 className="text-3xl md:text-5xl font-bold mb-4">{slide.title}</h1>
              <p className="text-lg md:text-xl mb-6 text-gray-200">{slide.description}</p>
              <Button
                label={slide.ctaText}
                icon="pi pi-arrow-right"
                iconPos="right"
                size="large"
                onClick={slide.ctaAction}
                className="bg-primary-600 hover:bg-primary-700 border-0"
              />
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mb-8">
      <Carousel
        value={slides}
        itemTemplate={slideTemplate}
        numVisible={1}
        numScroll={1}
        circular
        autoplayInterval={5000}
        showNavigators
        showIndicators
      />
    </div>
  );
}
