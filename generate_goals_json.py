
import pandas as pd
import json
import os

# Task 1: Setup & Data Loading
REP1_CSV = r'C:\Users\10113120\OneDrive - MANN+HUMMEL GMBH\Partner RLS PBI\backend\Rep1_Goals.csv'
REP2_CSV = r'C:\Users\10113120\OneDrive - MANN+HUMMEL GMBH\Partner RLS PBI\backend\Rep2_Goals.csv'
OUTPUT_JSON = r'C:\Users\10113120\OneDrive - MANN+HUMMEL GMBH\Partner RLS PBI\frontend\src\data\goals.json'

MONTHLY_WEIGHTS = [0.083003953, 0.079051383, 0.086956522, 0.086956522, 0.079051383, 0.086956522, 0.086956522, 0.083003953, 0.083003953, 0.086956522, 0.075098814, 0.083003953]

def process_goals():
    df1 = pd.read_csv(REP1_CSV)
    df2 = pd.read_csv(REP2_CSV)
    
    df1.columns = df1.columns.str.strip()
    df2.columns = df2.columns.str.strip()

    # Clean '2026 Target' strings to floats
    df1['2026 Target'] = df1['2026 Target'].astype(str).str.replace('$', '', regex=False).str.replace(',', '', regex=False).str.strip().astype(float)
    df2['2026 Target'] = df2['2026 Target'].astype(str).str.replace('$', '', regex=False).str.replace(',', '', regex=False).str.strip().astype(float)

    master_goals = { "rep1": {}, "rep2": {} }

    # Process Rep 1 (Customer level)
    for rep, group in df1.groupby('Ship-to Sales Rep 1'):
        base_target = group['2026 Target'].sum()
        total_target = base_target + 550000
        monthly_array = [round(total_target * w, 2) for w in MONTHLY_WEIGHTS]
        
        customers = {}
        for _, row in group.iterrows():
            # Safely extract customer num/name using fallback positions if exact headers vary
            cust_num = str(row.get('Customer Number', row.iloc[2])).replace('.0', '').strip()
            cust_name = str(row.get('Customer Name', row.iloc[1])).strip()
            target = float(row['2026 Target'])
            cust_monthly = [round(target * w, 2) for w in MONTHLY_WEIGHTS]
            
            customers[cust_num] = {
                "name": cust_name,
                "target": round(target, 2),
                "monthlyTargets": cust_monthly
            }

        master_goals["rep1"][str(rep)] = {
            "baseTarget": round(base_target, 2),
            "newBizPad": 550000,
            "totalTarget": round(total_target, 2),
            "monthlyTargets": monthly_array,
            "customers": customers
        }

    # Process Rep 2 (City/State level)
    for rep, group in df2.groupby('Ship-to Sales Rep 2'):
        base_target = group['2026 Target'].sum()
        total_target = base_target + 700000
        monthly_array = [round(total_target * w, 2) for w in MONTHLY_WEIGHTS]
        
        locations = {}
        for _, row in group.iterrows():
            state = str(row.get('State', row.iloc[2] if len(row) > 2 else 'Unknown')).strip()
            city = str(row.get('City', row.iloc[1] if len(row) > 1 else 'Unknown')).strip()
            loc_key = f"{state}-{city}"
            target = float(row['2026 Target'])
            
            if loc_key not in locations:
                locations[loc_key] = { "state": state, "city": city, "target": 0.0, "monthlyTargets": [0.0]*12 }
                
            locations[loc_key]["target"] += target
            for m in range(12): locations[loc_key]["monthlyTargets"][m] += (target * MONTHLY_WEIGHTS[m])

        for k in locations:
            locations[k]["target"] = round(locations[k]["target"], 2)
            locations[k]["monthlyTargets"] = [round(v, 2) for v in locations[k]["monthlyTargets"]]

        master_goals["rep2"][str(rep)] = {
            "baseTarget": round(base_target, 2),
            "newBizPad": 700000,
            "totalTarget": round(total_target, 2),
            "monthlyTargets": monthly_array,
            "locations": locations
        }

    os.makedirs(os.path.dirname(OUTPUT_JSON), exist_ok=True)
    
    with open(OUTPUT_JSON, 'w') as f:
        json.dump(master_goals, f, indent=4)
        
    print(f"[*] Successfully generated hierarchical goals at {OUTPUT_JSON}")

if __name__ == '__main__':
    process_goals()
