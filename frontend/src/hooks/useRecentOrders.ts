import { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase';

export interface RecentOrder {
  Order_Number: string;
  Customer_Number: string;
  Customer_Name: string;
  REP_1: string;
  Category: string;
  EnteredDate: string;
  Booked_Sales: number;
  Booked_Qty: number;
  Invoice_Date: string;
  Invoice_Number: string;
  Invoiced_Sales: number;
  Invoiced_Qty: number;
  Status: string;
}

const calculateOrderStatus = (invoiced: number, booked: number): string => {
  if (invoiced < 0) return 'Credit / Return';
  if (invoiced >= booked || (booked === 0 && invoiced > 0)) return 'Fully Invoiced';
  if (invoiced > 0 && invoiced < booked) return 'Partially Invoiced';
  if (booked > 0 && invoiced <= 0) return 'Open / Pending';
  return 'Unknown';
};

export function useRecentOrders(repId: string | null | undefined) {
  const [orders, setOrders] = useState<RecentOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchOrders() {
      if (!repId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const q = query(collection(db, 'recent_orders'), where('REP_1', '==', repId));
        const querySnapshot = await getDocs(q);

        const fetchedOrders = querySnapshot.docs.map(doc => {
          const data = doc.data();
          const booked = Number(data.Booked_Sales) || 0;
          const invoiced = Number(data.Invoiced_Sales) || 0;
          return { ...data, Booked_Sales: booked, Invoiced_Sales: invoiced, Status: calculateOrderStatus(invoiced, booked) } as RecentOrder;
        });

        setOrders(fetchedOrders);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch recent orders');
      } finally {
        setLoading(false);
      }
    }
    fetchOrders();
  }, [repId]);

  return { orders, loading, error };
}