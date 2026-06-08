import requests
from bs4 import BeautifulSoup
import json
import time
from datetime import datetime, timedelta
import logging
from typing import List, Dict, Optional
import re
from urllib.parse import urljoin

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class MutualFundScraper:
    def __init__(self):
        self.base_url = "https://www.moneycontrol.com"
        self.headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5",
            "Accept-Encoding": "gzip, deflate",
            "Connection": "keep-alive",
            "Upgrade-Insecure-Requests": "1",
        }
        self.session = requests.Session()
        self.session.headers.update(self.headers)
        
    def classify_category(self, raw_category: str) -> str:
        """Classify raw category into standardized categories"""
        if not raw_category:
            return "Others"
            
        raw = raw_category.lower().strip()
        
        # Category mapping
        category_mapping = {
            "large cap": "Large Cap",
            "largecap": "Large Cap",
            "large-cap": "Large Cap",
            "mid cap": "Mid Cap", 
            "midcap": "Mid Cap",
            "mid-cap": "Mid Cap",
            "small cap": "Small Cap",
            "smallcap": "Small Cap", 
            "small-cap": "Small Cap",
            "multi cap": "Multi Cap",
            "multicap": "Multi Cap",
            "multi-cap": "Multi Cap",
            "flexi cap": "Flexi Cap",
            "flexicap": "Flexi Cap",
            "flexi-cap": "Flexi Cap",
            "elss": "ELSS",
            "equity linked saving scheme": "ELSS",
            "sector": "Sectoral/Thematic",
            "sectoral": "Sectoral/Thematic",
            "thematic": "Sectoral/Thematic",
            "hybrid": "Hybrid",
            "balanced": "Hybrid",
            "debt": "Debt",
            "arbitrage": "Arbitrage",
            "index": "Index",
            "etf": "ETF"
        }
        
        for key, value in category_mapping.items():
            if key in raw:
                return value
                
        # Check for specific patterns
        if any(word in raw for word in ["equity", "growth"]):
            return "Equity"
        elif any(word in raw for word in ["debt", "income", "bond"]):
            return "Debt"
        elif "liquid" in raw:
            return "Liquid"
        elif "gold" in raw:
            return "Gold"
        else:
            return "Others"
    
    def parse_nav_value(self, nav_str: str) -> Optional[float]:
        """Parse NAV value from string"""
        if not nav_str:
            return None
            
        # Remove currency symbols and whitespace
        nav_clean = re.sub(r'[^\d.]', '', nav_str)
        
        try:
            return float(nav_clean)
        except ValueError:
            return None
    
    def parse_percentage(self, percent_str: str) -> Optional[float]:
        """Parse percentage value from string"""
        if not percent_str:
            return None
            
        # Remove % sign and whitespace
        percent_clean = re.sub(r'[^\d.-]', '', percent_str)
        
        try:
            return float(percent_clean)
        except ValueError:
            return None
    
    def scrape_moneycontrol_funds(self, category: str = None) -> List[Dict]:
        """Scrape mutual funds from Moneycontrol"""
        logger.info(f"Scraping mutual funds from Moneycontrol...")
        
        try:
            # Moneycontrol mutual fund performance tracker
            url = "https://www.moneycontrol.com/mutual-funds/performance-tracker/returns/1-year"
            
            response = self.session.get(url, timeout=30)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            funds = []
            
            # Find the main table with fund data
            tables = soup.find_all('table')
            fund_table = None
            
            for table in tables:
                if 'returns' in str(table).lower() or 'fund' in str(table).lower():
                    fund_table = table
                    break
            
            if not fund_table:
                logger.warning("Could not find fund data table")
                return self._get_sample_data()
            
            # Extract fund data from table rows
            rows = fund_table.find_all('tr')
            
            for row in rows[1:]:  # Skip header row
                cols = row.find_all('td')
                
                if len(cols) >= 6:
                    try:
                        # Extract fund details
                        fund_name = cols[0].text.strip()
                        fund_category = cols[1].text.strip() if len(cols) > 1 else ""
                        nav = self.parse_nav_value(cols[2].text.strip()) if len(cols) > 2 else None
                        returns_1y = self.parse_percentage(cols[3].text.strip()) if len(cols) > 3 else None
                        returns_3y = self.parse_percentage(cols[4].text.strip()) if len(cols) > 4 else None
                        returns_5y = self.parse_percentage(cols[5].text.strip()) if len(cols) > 5 else None
                        
                        # Classify category
                        standardized_category = self.classify_category(fund_category)
                        
                        fund_data = {
                            "name": fund_name,
                            "category": standardized_category,
                            "raw_category": fund_category,
                            "nav": nav,
                            "returns": {
                                "1y": returns_1y,
                                "3y": returns_3y, 
                                "5y": returns_5y
                            },
                            "lastUpdated": datetime.now().isoformat(),
                            "source": "Moneycontrol"
                        }
                        
                        funds.append(fund_data)
                        
                    except Exception as e:
                        logger.warning(f"Error parsing row: {e}")
                        continue
            
            logger.info(f"Successfully scraped {len(funds)} funds")
            return funds if funds else self._get_sample_data()
            
        except Exception as e:
            logger.error(f"Error scraping Moneycontrol: {e}")
            return self._get_sample_data()
    
    def scrape_amfi_funds(self) -> List[Dict]:
        """Scrape funds from AMFI (Association of Mutual Funds in India)"""
        logger.info("Scraping funds from AMFI...")
        
        try:
            # AMFI NAV data
            url = "https://www.amfiindia.com/spages/NAVAll.txt"
            
            response = self.session.get(url, timeout=30)
            response.raise_for_status()
            
            funds = []
            lines = response.text.strip().split('\n')
            
            for line in lines[1:]:  # Skip header
                if ';' in line:
                    parts = line.split(';')
                    
                    if len(parts) >= 6:
                        try:
                            fund_name = parts[3].strip()
                            fund_category = parts[4].strip()
                            nav = self.parse_nav_value(parts[5].strip())
                            
                            # Classify category
                            standardized_category = self.classify_category(fund_category)
                            
                            fund_data = {
                                "name": fund_name,
                                "category": standardized_category,
                                "raw_category": fund_category,
                                "nav": nav,
                                "returns": {
                                    "1y": None,
                                    "3y": None,
                                    "5y": None
                                },
                                "lastUpdated": datetime.now().isoformat(),
                                "source": "AMFI"
                            }
                            
                            funds.append(fund_data)
                            
                        except Exception as e:
                            logger.warning(f"Error parsing AMFI line: {e}")
                            continue
            
            logger.info(f"Successfully scraped {len(funds)} funds from AMFI")
            return funds
            
        except Exception as e:
            logger.error(f"Error scraping AMFI: {e}")
            return []
    
    def _get_sample_data(self) -> List[Dict]:
        """Return sample data for testing"""
        logger.info("Using sample data")
        
        sample_funds = [
            {
                "name": "SBI Bluechip Fund",
                "category": "Large Cap",
                "raw_category": "Large Cap",
                "nav": 65.23,
                "returns": {
                    "1y": 12.5,
                    "3y": 35.2,
                    "5y": 48.7
                },
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            },
            {
                "name": "HDFC Mid-Cap Opportunities",
                "category": "Mid Cap", 
                "raw_category": "Mid Cap",
                "nav": 142.56,
                "returns": {
                    "1y": 18.3,
                    "3y": 42.1,
                    "5y": 61.2
                },
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            },
            {
                "name": "Axis Small Cap Fund",
                "category": "Small Cap",
                "raw_category": "Small Cap", 
                "nav": 89.34,
                "returns": {
                    "1y": 22.7,
                    "3y": 58.9,
                    "5y": 73.4
                },
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            },
            {
                "name": "ICICI Prudential Multicap Fund",
                "category": "Multi Cap",
                "raw_category": "Multi Cap",
                "nav": 156.78,
                "returns": {
                    "1y": 15.8,
                    "3y": 38.5,
                    "5y": 56.3
                },
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            },
            {
                "name": "Reliance Flexi Cap Fund",
                "category": "Flexi Cap",
                "raw_category": "Flexi Cap",
                "nav": 98.45,
                "returns": {
                    "1y": 19.2,
                    "3y": 45.7,
                    "5y": 62.8
                },
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            },
            {
                "name": "ELSS Tax Saver Fund",
                "category": "ELSS",
                "raw_category": "ELSS",
                "nav": 67.89,
                "returns": {
                    "1y": 16.4,
                    "3y": 40.3,
                    "5y": 59.1
                },
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            },
            {
                "name": "TATA Digital India Fund",
                "category": "Sectoral/Thematic",
                "raw_category": "Technology",
                "nav": 112.34,
                "returns": {
                    "1y": 28.9,
                    "3y": 52.4,
                    "5y": 78.6
                },
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            }
        ]
        
        return sample_funds
    
    def scrape_all_sources(self) -> List[Dict]:
        """Scrape from all available sources"""
        all_funds = []
        
        # Scrape from Moneycontrol
        moneycontrol_funds = self.scrape_moneycontrol_funds()
        all_funds.extend(moneycontrol_funds)
        
        # Scrape from AMFI
        amfi_funds = self.scrape_amfi_funds()
        all_funds.extend(amfi_funds)
        
        # Remove duplicates based on name
        unique_funds = {}
        for fund in all_funds:
            fund_name = fund["name"].lower().strip()
            if fund_name not in unique_funds:
                unique_funds[fund_name] = fund
            else:
                # Update with more recent data
                if fund["lastUpdated"] > unique_funds[fund_name]["lastUpdated"]:
                    unique_funds[fund_name] = fund
        
        logger.info(f"Total unique funds collected: {len(unique_funds)}")
        return list(unique_funds.values())

if __name__ == "__main__":
    scraper = MutualFundScraper()
    funds = scraper.scrape_all_sources()
    
    # Save to JSON file as cache locally
    with open('mutual_funds_data.json', 'w', encoding='utf-8') as f:
        json.dump(funds, f, indent=2, ensure_ascii=False)
    
    # Crucial: Output ONLY JSON to stdout so Node's childProcess can parse it
    print(json.dumps(funds))
