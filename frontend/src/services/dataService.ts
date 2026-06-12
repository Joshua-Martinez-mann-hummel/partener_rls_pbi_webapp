import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import type { PerformanceRecord } from '../types';

export async function fetchRepData(repId: string): Promise<PerformanceRecord[]> {
  try {
    const collectionRef = collection(db, 'rep_performance');
    const q = repId === 'ALL' 
      ? query(collectionRef) 
      : query(collectionRef, where('REP_1', '==', repId));
    
    const querySnapshot = await getDocs(q);
    
    const records: PerformanceRecord[] = [];
    querySnapshot.forEach((doc) => {
      // Cast the data to our interface. Note: you might want to add
      // runtime validation (e.g., Zod) here in a production app.
      records.push(doc.data() as PerformanceRecord);
    });
    
    return records;
  } catch (error) {
    console.error("Error fetching rep data:", error);
    throw error;
  }
}

export async function fetchMetadata(): Promise<Date | null> {
  try {
    const docSnap = await getDoc(doc(db, 'globals', 'metadata'));
    if (docSnap.exists() && docSnap.data().last_updated) {
      return docSnap.data().last_updated.toDate();
    }
  } catch (error) {}
  return null;
}
