import pandas as pd
import firebase_admin
from firebase_admin import credentials, firestore
import os
import time

# --- Configurations ---
BOOKINGS_CSV = r'C:\Users\10113120\OneDrive - MANN+HUMMEL GMBH\Partner RLS PBI\backend\bookings.csv'
INVOICES_CSV = r'C:\Users\10113120\OneDrive - MANN+HUMMEL GMBH\Partner RLS PBI\backend\invoices.csv'
GEO_CSV      = r'C:\Users\10113120\OneDrive - MANN+HUMMEL GMBH\Partner RLS PBI\backend\geo_mapping.csv'
SEI_FALLBACK_CSV = r'C:\Users\10113120\OneDrive - MANN+HUMMEL GMBH\Partner RLS PBI\backend\Customer Addresses with Sales Reps.csv'
KEY_PATH     = r'C:\Users\10113120\OneDrive - MANN+HUMMEL GMBH\Partner RLS PBI\mh-rep2-pbi-webapp-firebase-adminsdk-fbsvc-2e8d13b591.json'
COLLECTION_NAME = 'rep_performance'
ORDER_TRACKER_BOOKINGS_CSV = r'C:\Users\10113120\OneDrive - MANN+HUMMEL GMBH\Partner RLS PBI\backend\order_tracker_bookings.csv'
ORDER_TRACKER_INVOICES_CSV = r'C:\Users\10113120\OneDrive - MANN+HUMMEL GMBH\Partner RLS PBI\backend\order_tracker_invoices.csv'
RECENT_COLLECTION_NAME = 'recent_orders'
DEBUG = False  # Set to False to actually write to Firestore

REP_PERFORMANCE_UPDATE = True
ORDER_TRACKER_UPDATE = True

def commit_with_retry(batch, max_retries=5):
    """Attempts to commit a Firestore batch, retrying on network failures."""
    for attempt in range(max_retries):
        try:
            batch.commit()
            return
        except Exception as e:
            if attempt < max_retries - 1:
                sleep_time = 2 ** attempt  # Exponential backoff: 1s, 2s, 4s, 8s
                print(f"  [!] Network hiccup ({e}). Retrying in {sleep_time} seconds...")
                time.sleep(sleep_time)
            else:
                raise  # If it fails 5 times in a row, crash and surface the error

def delete_collection(db, collection_name, batch_size=500):
    """Deletes all documents in a collection in batches to clear out old data."""
    coll_ref = db.collection(collection_name)
    print(f"Wiping existing data in collection '{collection_name}'...")
    deleted_total = 0
    while True:
        docs = list(coll_ref.limit(batch_size).stream())
        if not docs:
            break
        batch = db.batch()
        for doc in docs:
            batch.delete(doc.reference)
        commit_with_retry(batch)
        deleted_total += len(docs)
        print(f"  Deleted {deleted_total} old records...")
    print(f"Successfully wiped {deleted_total} old records.")

def push_to_firestore():
    # 1. Initialize Firebase
    if not firebase_admin._apps:
        cred = credentials.Certificate(KEY_PATH)
        firebase_admin.initialize_app(cred)
    db = firestore.client()
    
    # 2. Load CSVs
    df_bookings = pd.read_csv(BOOKINGS_CSV)
    df_invoices = pd.read_csv(INVOICES_CSV)
    df_geo      = pd.read_csv(GEO_CSV)
    
    try:
        df_fallback = pd.read_csv(SEI_FALLBACK_CSV)
        df_fallback = df_fallback[['Address', 'Province', 'City']]
        df_fallback = df_fallback.rename(columns={'Province': 'Fallback_State', 'City': 'Fallback_City'})
        df_fallback = df_fallback.fillna('Unknown')
        df_fallback['Address'] = df_fallback['Address'].astype(str)
        df_fallback = df_fallback.drop_duplicates(subset=['Address'])
    except FileNotFoundError:
        print("[!] SEI Fallback CSV not found. Proceeding without fallback mapping.")
        df_fallback = pd.DataFrame(columns=['Address', 'Fallback_State', 'Fallback_City'])

    # 3. Standardize Fact Columns (Bookings & Invoices)
    fact_dimensions = ['Year', 'Month', 'YearMonth', 'Customer_Number', 'Customer_Name', 'REP_1', 'Salesperson', 'Address_Code', 'Category']
    
    df_bookings.columns = fact_dimensions + ['Booked_Sales', 'Booked_Qty']
    df_invoices.columns = fact_dimensions + ['Invoiced_Sales', 'Invoiced_Qty']
    
    # Standardize Geo Columns
    df_geo.columns = ['Customer_Number', 'Geo_Customer_Name', 'Address_Code', 'Country', 'State', 'City']
    
    # --- NEW FIX: Prevent row duplication by forcing unique geo mappings ---
    df_geo = df_geo.drop_duplicates(subset=['Customer_Number', 'Address_Code'])
    
    # 4. Type Casting & Missing Values (CRITICAL to prevent dropped rows during GroupBy)
    for df in [df_bookings, df_invoices]:
        # Fill numeric time dimensions (0 represents blank/unknown)
        df['Year']      = df['Year'].fillna(0).astype(int)
        df['Month']     = df['Month'].fillna(0).astype(int)
        df['YearMonth'] = df['YearMonth'].fillna(0).astype(int)
        
        # Fill categorical dimensions with 'Unknown'
        for col in ['Customer_Number', 'Customer_Name', 'REP_1', 'Salesperson', 'Address_Code', 'Category']:
            df[col] = df[col].fillna('Unknown').astype(str).replace('nan', 'Unknown')

    for col in ['Customer_Number', 'Address_Code']:
        df_geo[col] = df_geo[col].fillna('Unknown').astype(str).replace('nan', 'Unknown')
    
    # --- NEW FIX: Aggregate data before merging to prevent Cartesian explosion ---
    df_bookings = df_bookings.groupby(fact_dimensions, as_index=False)[['Booked_Sales', 'Booked_Qty']].sum()
    df_invoices = df_invoices.groupby(fact_dimensions, as_index=False)[['Invoiced_Sales', 'Invoiced_Qty']].sum()

    # 5. Merge the Facts
    df_final = pd.merge(df_bookings, df_invoices, on=fact_dimensions, how='outer')
    
    # Fill missing financials with 0
    numeric_cols = ['Booked_Sales', 'Booked_Qty', 'Invoiced_Sales', 'Invoiced_Qty']
    df_final[numeric_cols] = df_final[numeric_cols].fillna(0)
    
    # 6. Attach Geo-Mapping
    # We drop 'Geo_Customer_Name' from df_geo so we don't end up with duplicate name columns
    df_final = pd.merge(
        df_final, 
        df_geo[['Customer_Number', 'Address_Code', 'Country', 'State', 'City']], 
        on=['Customer_Number', 'Address_Code'], 
        how='left'
    )
    
    # Fill missing strings with empty strings
    df_final = df_final.fillna('')
    
    # --- Apply Fallback Logic ---
    df_final = pd.merge(
        df_final,
        df_fallback,
        left_on='Address_Code',
        right_on='Address',
        how='left'
    )
    
    state_mask = df_final['State'].isin(['', 'Unknown']) & df_final['Fallback_State'].notna()
    df_final.loc[state_mask, 'State'] = df_final.loc[state_mask, 'Fallback_State']
    
    city_mask = df_final['City'].isin(['', 'Unknown']) & df_final['Fallback_City'].notna()
    df_final.loc[city_mask, 'City'] = df_final.loc[city_mask, 'Fallback_City']
    
    df_final = df_final.drop(columns=['Address', 'Fallback_State', 'Fallback_City'])

    # --- Print Post-Fallback Diagnostic ---
    unmapped_mask = df_final['State'].isin(['', 'Unknown']) | df_final['City'].isin(['', 'Unknown'])
    unmapped_records = unmapped_mask.sum()
    unmapped_addresses = df_final.loc[unmapped_mask, 'Address_Code'].nunique()
    print(f"[*] Post-fallback mapping diagnostic: {unmapped_records} records ({unmapped_addresses} unique addresses) are still missing City/State mapping.")

    try:
        total_existing = db.collection(COLLECTION_NAME).count().get()[0][0].value
        print(f"Found {total_existing} existing records in collection '{COLLECTION_NAME}'.")
    except Exception:
        pass

    # 7. Push to Firebase
    total_records = len(df_final)
    
    if DEBUG:
        print(f"[DEBUG MODE] Data processing complete.")
        print(f"[DEBUG MODE] It would take {total_records} writes to enter all this data into the database.")
        
        print("\n[DEBUG MODE] --- Sample Document (Historical Analytics) ---")
        if not df_final.empty:
            sample_df = df_final[df_final['YearMonth'] == 202505]
            sample_row = sample_df.iloc[0] if not sample_df.empty else df_final.iloc[0]
            for key, value in sample_row.to_dict().items():
                print(f"  {key}: {value}")

        print("\n[DEBUG MODE] --- Validating MAYBERRY data ---")
        df_mayberry = df_final[df_final['REP_1'] == 'MAYBERRY']
        if df_mayberry.empty:
            print("  No records found for MAYBERRY.")
        else:
            mayberry_summary = df_mayberry.groupby('YearMonth')[['Invoiced_Sales', 'Booked_Sales']].sum().reset_index()
            mayberry_summary = mayberry_summary.sort_values('YearMonth')
            print(mayberry_summary.to_string(index=False))
            print("\nGrand Totals:")
            print(f"  Invoiced_Sales: ${df_mayberry['Invoiced_Sales'].sum():,.2f}")
            print(f"  Booked_Sales:   ${df_mayberry['Booked_Sales'].sum():,.2f}\n")
        return

    # 8. Wipe the old database collection completely before pushing new records
    delete_collection(db, COLLECTION_NAME)

    batch = db.batch()
    counter = 0
    
    for _, row in df_final.iterrows():
        # Deterministic ID: YearMonth_CustomerNum_Address_Category
        # (Using int() on YearMonth because Pandas iterrows casts ints to floats like 202505.0)
        doc_id = f"{int(row['YearMonth'])}_{row['Customer_Number']}_{row['Address_Code']}_{row['Category']}".replace(" ", "_").replace("/", "_")
        doc_ref = db.collection(COLLECTION_NAME).document(doc_id)
        batch.set(doc_ref, row.to_dict())
        counter += 1
        
        if counter % 500 == 0:
            commit_with_retry(batch)
            print(f"Committed {counter} / {total_records} records...")
            batch = db.batch()
            
    if counter % 500 != 0:
        commit_with_retry(batch)
        
    try:
        db.collection('globals').document('metadata').set({'last_updated': firestore.SERVER_TIMESTAMP})
    except Exception:
        pass
        
    print(f"Success. Unified and pushed {counter} records to Firestore.")

def push_recent_orders():
    # 1. Initialize DB connection
    if not firebase_admin._apps:
        cred = credentials.Certificate(KEY_PATH)
        firebase_admin.initialize_app(cred)
    db = firestore.client()
    
    # 2. Load CSVs safely
    try:
        df_bookings = pd.read_csv(ORDER_TRACKER_BOOKINGS_CSV)
        df_invoices = pd.read_csv(ORDER_TRACKER_INVOICES_CSV)
    except FileNotFoundError as e:
        print(f"[!] Live Order Tracker skipped. Missing file: {e}")
        return

    # 3. Standardize Columns
    df_bookings.columns = ['EnteredDate', 'Order_Number', 'Customer_Number', 'Customer_Name', 'REP_1', 'Category', 'Booked_Sales', 'Booked_Qty']
    df_invoices.columns = ['Invoice_Date', 'Invoice_Number', 'Order_Number', 'Customer_Number', 'Customer_Name', 'REP_1', 'Category', 'Invoiced_Sales', 'Invoiced_Qty']

    # 4. Handle Missing Key Identifiers & Type Casting
    for df in [df_bookings, df_invoices]:
        for col in ['Customer_Number', 'Order_Number', 'Category', 'REP_1']:
            df[col] = df[col].fillna('Unknown').astype(str).replace('nan', 'Unknown')

    # 5. Group by explicitly to avoid Cartesian explosions on order line items
    bookings_keys = ['Order_Number', 'Customer_Number', 'Customer_Name', 'REP_1', 'Category', 'EnteredDate']
    df_bookings = df_bookings.groupby(bookings_keys, as_index=False)[['Booked_Sales', 'Booked_Qty']].sum()
    
    invoices_keys = ['Order_Number', 'Customer_Number', 'Customer_Name', 'REP_1', 'Category', 'Invoice_Date', 'Invoice_Number']
    df_invoices = df_invoices.groupby(invoices_keys, as_index=False)[['Invoiced_Sales', 'Invoiced_Qty']].sum()

    # 6. Merge Pipelines
    merge_keys = ['Order_Number', 'Customer_Number', 'Customer_Name', 'REP_1', 'Category']
    df_final = pd.merge(df_bookings, df_invoices, on=merge_keys, how='outer')
    
    numeric_cols = ['Booked_Sales', 'Booked_Qty', 'Invoiced_Sales', 'Invoiced_Qty']
    df_final[numeric_cols] = df_final[numeric_cols].fillna(0)
    df_final = df_final.fillna('')

    try:
        current_count = db.collection(RECENT_COLLECTION_NAME).count().get()[0][0].value
        print(f"Found {current_count} existing records in collection '{RECENT_COLLECTION_NAME}'.")
    except Exception:
        pass

    # 7. Write to Firestore Collection
    if DEBUG:
        print(f"[DEBUG MODE] Live Order Tracker processing complete. It would write {len(df_final)} documents.")
        
        print("\n[DEBUG MODE] --- Sample Document (Live Order Tracker) ---")
        if not df_final.empty:
            sample_row = df_final.iloc[0]
            doc_id = f"{sample_row['Order_Number']}_{sample_row['Customer_Number']}_{sample_row['Category']}".replace(" ", "_").replace("/", "_")
            print(f"  [Document ID]: {doc_id}")
            for key, value in sample_row.to_dict().items():
                print(f"  {key}: {value}")
        return
        
    print(f"Pushing {len(df_final)} recent orders to Firestore...")
    batch = db.batch()
    counter = 0
    
    for _, row in df_final.iterrows():
        doc_id = f"{row['Order_Number']}_{row['Customer_Number']}_{row['Category']}".replace(" ", "_").replace("/", "_")
        doc_ref = db.collection(RECENT_COLLECTION_NAME).document(doc_id)
        
        batch.set(doc_ref, row.to_dict(), merge=True)
        counter += 1
        
        if counter % 500 == 0:
            commit_with_retry(batch)
            print(f"  Committed {counter} / {len(df_final)} recent orders...")
            batch = db.batch()
            
    if counter % 500 != 0:
        commit_with_retry(batch)
        
    print(f"Success. Pushed {counter} recent orders to Firestore.")

if __name__ == '__main__':
    if REP_PERFORMANCE_UPDATE:
        print("--- STARTING PIPELINE A: Historical Analytics ---")
        push_to_firestore()
    else:
        print("--- SKIPPING PIPELINE A: Historical Analytics (rep_performance_update = False) ---")
        
    if ORDER_TRACKER_UPDATE:
        print("\n--- STARTING PIPELINE B: Live Order Tracker ---")
        push_recent_orders()
    else:
        print("\n--- SKIPPING PIPELINE B: Live Order Tracker (order_tracker_update = False) ---")