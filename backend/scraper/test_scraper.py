#!/usr/bin/env python3

import sys
import os
import json
from datetime import datetime

# Add the current directory to Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from moneycontrol_scraper import MoneycontrolScraper

def test_scraper():
    """Test the Moneycontrol scraper"""
    print("🧪 Testing Moneycontrol Mutual Fund Scraper")
    print("=" * 50)
    
    # Initialize scraper
    scraper = MoneycontrolScraper()
    
    # The URL provided by the user
    url = "https://www.moneycontrol.com/mutual-funds/find-fund/returns?&amc=IIFLMF,AMF,BIRMUTF,AS,AOMF,AP,GS,AXMF,BFMF,ANZGRMUTF,BAXMF,BOBMUF,CANMUTF,CMF,CHMF,DSIF,DSPMLMF,IFS,EDELWMF,TEMMUFT,INDIABMF,HDFCMUTF,HMF,HSBCMUTF,PRUICM,ILFSMF,LIMF,PS,ITIMF,JBMF,JMMTFN,KMFLAMC,LICAMCL,LS,MAHMF,MIRAEMF,MOMF,PEERMF,RELCAPM,NJMF,OBMF,PMF,PPFMF,QS,ESCOMUF,QMF,SAMCOMF,SBIMUTF,SHMF,SUNMUTF,TATMUTF,TAUMUTF,TWCMF,TS,TMF,UMF,UKBCMF,UTIMUTFD,YESMF,ZMF&invtype=Equity&category=Multi%20Cap%20Fund,Large%20Cap%20Fund,Large%20%26%20Mid%20Cap%20Fund,Mid%20Cap%20Fund,Small%20Cap%20Fund,ELSS,Dividend%20Yield%20Fund,Sectoral%2FThematic,Contra%20Fund,Focused%20Fund,Value%20Fund,Flexi%20Cap%20Fund&rank=1,2&MATURITY_TYPE=OPEN%20ENDED&SHOWAUM=Y&ASSETSIZE=100"
    
    print(f"📊 URL: {url}")
    print()
    
    # Parse URL parameters
    url_params = scraper.parse_url_params(url)
    print("📋 Parsed URL Parameters:")
    for key, value in url_params.items():
        print(f"  {key}: {value}")
    print()
    
    # Scrape funds
    print("🔄 Starting to scrape funds...")
    funds = scraper.scrape_all_amc_funds(url)
    
    print(f"✅ Successfully scraped {len(funds)} mutual funds")
    print()
    
    # Display sample data
    if funds:
        print("📋 Sample Fund Data:")
        print("-" * 50)
        for i, fund in enumerate(funds[:3]):  # Show first 3 funds
            print(f"Fund {i+1}:")
            print(f"  Name: {fund.get('name', 'N/A')}")
            print(f"  Fund House: {fund.get('fundHouse', 'N/A')}")
            print(f"  Category: {fund.get('category', 'N/A')}")
            print(f"  NAV: {fund.get('nav', 'N/A')}")
            print(f"  Returns 1Y: {fund.get('returns', {}).get('1y', 'N/A')}%")
            print(f"  Risk Level: {fund.get('riskLevel', 'N/A')}")
            print(f"  AUM: {fund.get('aum', 'N/A')}")
            print()
    
    # Save to JSON file
    output_file = 'moneycontrol_mutual_funds.json'
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(funds, f, indent=2, ensure_ascii=False)
    
    print(f"💾 Data saved to {output_file}")
    
    # Print summary statistics
    if funds:
        categories = {}
        fund_houses = {}
        risk_levels = {}
        
        for fund in funds:
            category = fund.get('category', 'Unknown')
            fund_house = fund.get('fundHouse', 'Unknown')
            risk_level = fund.get('riskLevel', 'Unknown')
            
            categories[category] = categories.get(category, 0) + 1
            fund_houses[fund_house] = fund_houses.get(fund_house, 0) + 1
            risk_levels[risk_level] = risk_levels.get(risk_level, 0) + 1
        
        print()
        print("📊 Summary Statistics:")
        print("-" * 50)
        print(f"📈 Categories ({len(categories)}):")
        for cat, count in sorted(categories.items(), key=lambda x: x[1], reverse=True):
            print(f"  {cat}: {count}")
        
        print(f"\n🏢 Fund Houses ({len(fund_houses)}):")
        for house, count in sorted(fund_houses.items(), key=lambda x: x[1], reverse=True)[:10]:
            print(f"  {house}: {count}")
        
        print(f"\n⚠️ Risk Levels:")
        for risk, count in sorted(risk_levels.items(), key=lambda x: x[1], reverse=True):
            print(f"  {risk}: {count}")
        
        # Performance summary
        returns_1y = [fund.get('returns', {}).get('1y', 0) for fund in funds if fund.get('returns', {}).get('1y')]
        if returns_1y:
            avg_return = sum(returns_1y) / len(returns_1y)
            max_return = max(returns_1y)
            min_return = min(returns_1y)
            
            print(f"\n📈 Performance Summary (1Y Returns):")
            print(f"  Average: {avg_return:.2f}%")
            print(f"  Maximum: {max_return:.2f}%")
            print(f"  Minimum: {min_return:.2f}%")
    
    print()
    print("🎉 Test completed successfully!")
    return funds

if __name__ == "__main__":
    test_scraper()
