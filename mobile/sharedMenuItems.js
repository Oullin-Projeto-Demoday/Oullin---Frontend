import { useEffect, useState } from 'react';

export const CUSTOMER_MENU_STORAGE_KEY = 'oullin-customer-menu-items';

function readCustomerMenuItems() {
  if (typeof window === 'undefined') return [];

  try {
    const storedItems = window.localStorage.getItem(CUSTOMER_MENU_STORAGE_KEY);
    if (!storedItems) return [];

    const parsedItems = JSON.parse(storedItems);
    if (
      !Array.isArray(parsedItems) ||
      !parsedItems.every((item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.category === 'string' &&
        typeof item.price === 'number',
      )
    ) {
      throw new Error('O cardápio compartilhado possui um formato inválido.');
    }

    return parsedItems.filter((item) => item.available !== false);
  } catch (error) {
    console.error('Não foi possível carregar o cardápio compartilhado.', error);
    return [];
  }
}

export function useCustomerMenuItems() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    function updateItems() {
      setItems(readCustomerMenuItems());
    }

    updateItems();
    if (typeof window === 'undefined') return undefined;

    window.addEventListener('storage', updateItems);
    return () => window.removeEventListener('storage', updateItems);
  }, []);

  return items;
}
