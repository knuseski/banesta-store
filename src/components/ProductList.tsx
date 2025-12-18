import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ProductCard } from './ProductCard';
import { ProductDetails } from './ProductDetails';
import { CartSidebar } from './CartSidebar';
import { HeroBanner } from './HeroBanner';
import { FeaturedProducts } from './FeaturedProducts';
import { SkeletonCard } from './SkeletonCard';
import { BreadcrumbNav } from './BreadcrumbNav';
import { useProducts } from '../hooks/useProducts';
import { useCartContext } from '../context/CartContext';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { Divider } from 'primereact/divider';
import type {Product} from "../types/Product.ts";

export function ProductList() {
  const { products, loading } = useProducts();
  const { getCartItemsCount } = useCartContext();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [cartVisible, setCartVisible] = useState(false);
  const [showAllProducts, setShowAllProducts] = useState(false);

  // Get unique categories
  const categories = Array.from(new Set(products.map(p => p.category)));
  const categoryOptions = [
    { label: 'Сите категории', value: 'ALL' },
    ...categories.map(cat => ({ label: cat, value: cat }))
  ];

  // Filter products
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.brand.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Featured products (first 4 in stock)
  const featuredProducts = products.filter(p => p.inStock).slice(0, 4);

  // New arrivals (last 4 products)
  const newArrivals = products.slice(-4).reverse();

  const handleCategoryClick = (category: string) => {
    setSelectedCategory(category);
    setShowAllProducts(true);
  };

  const isHomepage = !searchQuery && !selectedCategory && !showAllProducts;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-primary-700 text-white py-6 mb-8">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-bold">Banesta Palaplast</h1>
              <p className="text-lg mt-2">Системи за наводнување и опрема</p>
            </div>
            <div className="flex gap-2">
              <Button
                icon="pi pi-shopping-cart"
                severity="secondary"
                outlined
                onClick={() => setCartVisible(true)}
                badge={getCartItemsCount() > 0 ? getCartItemsCount().toString() : undefined}
                badgeClassName="p-badge-danger"
              />
              <Link to="/admin">
                <Button
                  label="Админ"
                  icon="pi pi-cog"
                  severity="secondary"
                />
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4">
        {/* Breadcrumb - Only when not on homepage */}
        {!isHomepage && (
          <BreadcrumbNav
            items={[
              { label: 'Производи' }
            ]}
          />
        )}

        {/* Hero Banner - Only on homepage */}
        {isHomepage && (
          <HeroBanner onCategoryClick={handleCategoryClick} />
        )}

        {/* Featured Products - Only on homepage */}
        {isHomepage && (
          <>
            {loading ? (
              <>
                <div className="mb-8">
                  <div className="flex items-center gap-3 mb-6">
                    <i className="pi pi-star-fill text-3xl text-primary-700"></i>
                    <h2 className="text-3xl font-bold text-gray-800">Издвоени производи</h2>
                  </div>
                  <div className="products-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {[...Array(4)].map((_, i) => (
                      <SkeletonCard key={i} />
                    ))}
                  </div>
                </div>

                <div className="mb-8">
                  <div className="flex items-center gap-3 mb-6">
                    <i className="pi pi-sparkles text-3xl text-primary-700"></i>
                    <h2 className="text-3xl font-bold text-gray-800">Нови пристигнати</h2>
                  </div>
                  <div className="products-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {[...Array(4)].map((_, i) => (
                      <SkeletonCard key={i} />
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
                <FeaturedProducts
                  products={featuredProducts}
                  onViewDetails={setSelectedProduct}
                  title="Издвоени производи"
                  icon="pi-star-fill"
                />

                <FeaturedProducts
                  products={newArrivals}
                  onViewDetails={setSelectedProduct}
                  title="Нови пристигнати"
                  icon="pi-sparkles"
                />
              </>
            )}

            <Divider />

            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold mb-4">Сите производи</h2>
              <Button
                label="Прикажи ги сите производи"
                icon="pi pi-th-large"
                onClick={() => setShowAllProducts(true)}
                size="large"
              />
            </div>
          </>
        )}

        {/* Search and Filter */}
        {!isHomepage && (
        <>
          <div className="bg-white p-4 rounded-lg shadow-md mb-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <span className="p-input-icon-left w-full">
                  <i className="pi pi-search ml-2" />
                  <InputText
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Пребарај производи..."
                    className="w-full pl-8"
                  />
                </span>
              </div>
              <div className="md:w-64">
                <Dropdown
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.value)}
                  options={categoryOptions}
                  placeholder="Избери категорија"
                  className="w-full"
                />
              </div>
            </div>
          </div>

          {/* Results count */}
          <div className="mb-4">
            <p className="text-gray-600">
              Пронајдени {filteredProducts.length} производи
            </p>
          </div>
        </>
        )}

        {/* Products Grid - Show when not homepage or when "show all" clicked */}
        {!isHomepage && (
        <>
        {loading ? (
          <div className="products-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
            {[...Array(8)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <>
            <div className="products-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onViewDetails={setSelectedProduct}
                />
              ))}
            </div>

            {/* No results */}
            {filteredProducts.length === 0 && (
              <div className="text-center py-12">
                <i className="pi pi-inbox text-6xl text-gray-300 mb-4"></i>
                <p className="text-xl text-gray-500">Нема пронајдено производи</p>
              </div>
            )}
          </>
        )}
        </>
        )}
      </div>

      {/* Product Details Dialog */}
      <ProductDetails
        product={selectedProduct}
        visible={selectedProduct !== null}
        onHide={() => setSelectedProduct(null)}
      />

      {/* Cart Sidebar */}
      <CartSidebar
        visible={cartVisible}
        onHide={() => setCartVisible(false)}
      />
    </div>
  );
}
