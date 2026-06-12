export interface PerformanceRecord {
  Year: number;
  Month: number;
  YearMonth: number;
  Customer_Number: string;
  Customer_Name: string; // Might be empty or missing on some rows
  REP_1: string;
  Address_Code?: string; // Optional
  Category: string;
  Booked_Sales?: number; // Optional/Default 0
  Booked_Qty?: number; // Optional/Default 0
  Invoiced_Sales?: number; // Optional/Default 0
  Invoiced_Qty?: number; // Optional/Default 0
  Country: string;
  State: string;
  City: string;
}
