import type {Product} from "../types/Product.ts";

export const products: Product[] = [
  {
    id: 1,
    name: 'Rain Bird 5000 Series Rotor Sprinkler',
    category: 'Sprinklers',
    brand: 'Rain Bird',
    price: 1250,
    description: 'Professional-grade rotor sprinkler for medium to large areas. Features adjustable arc and radius for precise water distribution.',
    image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=400',
    specifications: {
      'Coverage': '7.6 - 15.2 meters',
      'Arc': '40° - 360°',
      'Pressure': '1.7 - 4.8 bar',
      'Connection': '1/2" female thread'
    },
    inStock: true
  },
  {
    id: 2,
    name: 'Hunter PGP-ADJ Rotor',
    category: 'Sprinklers',
    brand: 'Hunter',
    price: 980,
    description: 'Durable gear-driven rotor with easy arc adjustment. Perfect for residential and commercial irrigation.',
    image: 'https://images.unsplash.com/photo-1592419044706-39796d40f98c?w=400',
    specifications: {
      'Coverage': '6.4 - 15.8 meters',
      'Arc': '50° - 360°',
      'Pressure': '2.1 - 7.0 bar',
      'Connection': '3/4" female thread'
    },
    inStock: true
  },
  {
    id: 3,
    name: 'Drip Irrigation Tape 16mm',
    category: 'Drip Irrigation',
    brand: 'Palaplast',
    price: 45,
    description: 'High-quality drip tape for efficient water delivery to crops. Available in 100m rolls.',
    image: 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?w=400',
    specifications: {
      'Diameter': '16mm',
      'Wall Thickness': '0.2mm',
      'Emitter Spacing': '30cm',
      'Flow Rate': '1.2 L/h per emitter',
      'Length': '100m roll'
    },
    inStock: true
  },
  {
    id: 4,
    name: 'uPVC Pressure Pipe PN10 - 63mm',
    category: 'Pipes & Fittings',
    brand: 'Palaplast',
    price: 320,
    description: 'Heavy-duty uPVC pressure pipe suitable for irrigation systems and water supply. 6-meter length.',
    image: 'https://images.unsplash.com/photo-1581092918484-8313e1b56160?w=400',
    specifications: {
      'Diameter': '63mm',
      'Pressure Rating': 'PN10 (10 bar)',
      'Material': 'uPVC',
      'Length': '6 meters',
      'Standard': 'EN 1452'
    },
    inStock: true
  },
  {
    id: 5,
    name: 'Galcon 7001 Irrigation Controller',
    category: 'Controllers',
    brand: 'Galcon',
    price: 4500,
    description: 'Smart irrigation controller with 4 stations. Programmable scheduling and rain sensor input.',
    image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400',
    specifications: {
      'Stations': '4',
      'Power': '24V AC',
      'Programs': '3 independent programs',
      'Display': 'LCD',
      'Features': 'Rain sensor compatible'
    },
    inStock: true
  },
  {
    id: 6,
    name: 'Toro 570 Series Pop-Up Sprinkler',
    category: 'Sprinklers',
    brand: 'Toro',
    price: 650,
    description: 'Reliable pop-up spray head for residential lawns and gardens. Easy radius and pattern adjustment.',
    image: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400',
    specifications: {
      'Pop-up Height': '4 inches (10cm)',
      'Coverage': '1.2 - 4.6 meters',
      'Arc': 'Fixed or adjustable',
      'Pressure': '1.0 - 3.4 bar',
      'Connection': '1/2" female thread'
    },
    inStock: true
  },
  {
    id: 7,
    name: 'PE Pipe for Drip Irrigation 32mm',
    category: 'Pipes & Fittings',
    brand: 'Palaplast',
    price: 125,
    description: 'Flexible polyethylene pipe ideal for drip irrigation mainlines. UV resistant, 50m coil.',
    image: 'https://images.unsplash.com/photo-1584466977773-e625c37cdd50?w=400',
    specifications: {
      'Diameter': '32mm',
      'Wall Thickness': '2.0mm',
      'Material': 'PE (Polyethylene)',
      'Pressure Rating': 'PN6 (6 bar)',
      'Length': '50m coil'
    },
    inStock: true
  },
  {
    id: 8,
    name: 'Rain Bird ESP-ME Modular Controller',
    category: 'Controllers',
    brand: 'Rain Bird',
    price: 8900,
    description: 'Professional modular controller expandable up to 22 stations. Advanced features for commercial use.',
    image: 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=400',
    specifications: {
      'Stations': '4-22 (expandable)',
      'Programs': '3 independent',
      'Power': '24V AC',
      'Display': 'Large LCD',
      'Features': 'Weather sensor, flow monitoring'
    },
    inStock: false
  },
  {
    id: 9,
    name: 'Solenoid Valve 24V AC - 1 inch',
    category: 'Valves',
    brand: 'Hunter',
    price: 1850,
    description: 'Heavy-duty irrigation solenoid valve with flow control. Reliable operation for years.',
    image: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=400',
    specifications: {
      'Size': '1 inch',
      'Voltage': '24V AC',
      'Pressure Range': '1.0 - 10.0 bar',
      'Flow Control': 'Yes',
      'Material': 'Reinforced nylon'
    },
    inStock: true
  },
  {
    id: 10,
    name: 'Micro Sprinkler Kit',
    category: 'Drip Irrigation',
    brand: 'Palaplast',
    price: 280,
    description: 'Complete micro sprinkler kit for greenhouse and garden use. Includes 20 sprinklers and connectors.',
    image: 'https://images.unsplash.com/photo-1591857177580-dc82b9ac4e1e?w=400',
    specifications: {
      'Quantity': '20 sprinklers',
      'Coverage': '1.5 - 2.5 meters radius',
      'Flow Rate': '40-120 L/h',
      'Connection': 'Barbed for 4mm tube',
      'Includes': 'Stakes and connectors'
    },
    inStock: true
  },
  {
    id: 11,
    name: 'Filter for Irrigation System 2 inch',
    category: 'Filters',
    brand: 'Palaplast',
    price: 3200,
    description: 'Y-type irrigation filter with stainless steel mesh. Protects drip systems from clogging.',
    image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=400',
    specifications: {
      'Size': '2 inch',
      'Mesh': '120 micron stainless steel',
      'Max Flow': '60 m³/h',
      'Pressure Rating': '10 bar',
      'Material': 'Polypropylene body'
    },
    inStock: true
  },
  {
    id: 12,
    name: 'Greenhouse Heating Pipe 40mm',
    category: 'Greenhouse',
    brand: 'Palaplast',
    price: 185,
    description: 'Specialized heating pipe for greenhouse applications. Excellent heat distribution.',
    image: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=400',
    specifications: {
      'Diameter': '40mm',
      'Material': 'PE-RT',
      'Temperature Range': '-40°C to +95°C',
      'Length': '6 meters',
      'Application': 'Greenhouse floor heating'
    },
    inStock: true
  }
];
