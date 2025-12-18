import { BreadCrumb } from 'primereact/breadcrumb';
import { useNavigate } from 'react-router-dom';
import type {MenuItem} from "primereact/menuitem";

interface BreadcrumbNavProps {
  items: MenuItem[];
}

export function BreadcrumbNav({ items }: BreadcrumbNavProps) {
  const navigate = useNavigate();

  const home: MenuItem = {
    icon: 'pi pi-home',
    command: () => navigate('/')
  };

  // Add command to all items for navigation
  const itemsWithCommand = items.map(item => ({
    ...item,
    command: item.command || (item.url ? () => navigate(item.url as string) : undefined)
  }));

  return (
    <div className="mb-6">
      <BreadCrumb
        model={itemsWithCommand}
        home={home}
        className="bg-white p-3 rounded-lg shadow-sm"
      />
    </div>
  );
}
