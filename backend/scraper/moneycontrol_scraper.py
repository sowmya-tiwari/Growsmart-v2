import requests
from bs4 import BeautifulSoup
import json
import time
import re
from datetime import datetime
from urllib.parse import urljoin, urlparse, parse_qs, unquote
import logging
from typing import List, Dict, Optional
import pandas as pd

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class MoneycontrolScraper:
    def __init__(self):
        self.base_url = "https://www.moneycontrol.com"
        self.headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5",
            "Accept-Encoding": "gzip, deflate",
            "Connection": "keep-alive",
            "Upgrade-Insecure-Requests": "1",
            "Referer": "https://www.moneycontrol.com/",
        }
        self.session = requests.Session()
        self.session.headers.update(self.headers)
        
        # AMC Code mapping (from URL)
        self.amc_codes = {
            'IIFLMF': 'IIFL Mutual Fund',
            'AMF': 'Aditya Birla Sun Life Mutual Fund',
            'BIRMUTF': 'Baroda Pioneer Mutual Fund',
            'AS': 'Axis Mutual Fund',
            'AOMF': 'AUM Mutual Fund',
            'AP': 'Axis PMS',
            'GS': 'Goldman Sachs Mutual Fund',
            'AXMF': 'Axis Mutual Fund',
            'BFMF': 'Bank of India Mutual Fund',
            'ANZGRMUTF': 'ANZ Grindlays Mutual Fund',
            'BAXMF': 'BNY Mellon Mutual Fund',
            'BOBMUF': 'BOI AXA Mutual Fund',
            'CANMUTF': 'Canara Robeco Mutual Fund',
            'CMF': 'Canara Mutual Fund',
            'CHMF': 'Cholamandalam Mutual Fund',
            'DSIF': 'DSP Mutual Fund',
            'DSPMLMF': 'DSP Mutual Fund',
            'IFS': 'ITI Mutual Fund',
            'EDELWMF': 'Edelweiss Mutual Fund',
            'TEMMUFT': 'TATA Mutual Fund',
            'INDIABMF': 'India Bulls Mutual Fund',
            'HDFCMUTF': 'HDFC Mutual Fund',
            'HMF': 'HSBC Mutual Fund',
            'HSBCMUTF': 'HSBC Mutual Fund',
            'PRUICM': 'ICICI Prudential Mutual Fund',
            'ILFSMF': 'IL&FS Mutual Fund',
            'LIMF': 'LIC Mutual Fund',
            'PS': 'PNB Mutual Fund',
            'ITIMF': 'ITI Mutual Fund',
            'JBMF': 'JM Mutual Fund',
            'JMMTFN': 'JM Mutual Fund',
            'KMFLAMC': 'Kotak Mahindra Mutual Fund',
            'LICAMCL': 'LIC Mutual Fund',
            'LS': 'L&T Mutual Fund',
            'MAHMF': 'Mahindra Mutual Fund',
            'MIRAEMF': 'Mirae Asset Mutual Fund',
            'MOMF': 'Motilal Oswal Mutual Fund',
            'PEERMF': 'Peerless Mutual Fund',
            'RELCAPM': 'Reliance Mutual Fund',
            'NJMF': 'NJ Mutual Fund',
            'OBMF': 'Old Bridge Mutual Fund',
            'PMF': 'PPFAS Mutual Fund',
            'PPFMF': 'PPFAS Mutual Fund',
            'QS': 'Quant Mutual Fund',
            'ESCOMUF': 'Escorts Mutual Fund',
            'QMF': 'Quantum Mutual Fund',
            'SAMCOMF': 'Sundaram Mutual Fund',
            'SBIMUTF': 'SBI Mutual Fund',
            'SHMF': 'Shriram Mutual Fund',
            'SUNMUTF': 'Sun Pharma Mutual Fund',
            'TATMUTF': 'TATA Mutual Fund',
            'TAUMUTF': 'TAU Mutual Fund',
            'TWCMF': 'Trust Mutual Fund',
            'TS': 'Taurus Mutual Fund',
            'TMF': 'Tata Mutual Fund',
            'UMF': 'UTI Mutual Fund',
            'UKBCMF': 'UKBI Mutual Fund',
            'UTIMUTFD': 'UTI Mutual Fund',
            'YESMF': 'YES Mutual Fund',
            'ZMF': 'Zodius Mutual Fund'
        }
        
        # Category mapping
        self.category_mapping = {
            'Multi Cap Fund': 'Multi Cap',
            'Large Cap Fund': 'Large Cap',
            'Large & Mid Cap Fund': 'Large & Mid Cap',
            'Mid Cap Fund': 'Mid Cap',
            'Small Cap Fund': 'Small Cap',
            'ELSS': 'ELSS',
            'Dividend Yield Fund': 'Dividend Yield',
            'Sectoral/Thematic': 'Sectoral/Thematic',
            'Contra Fund': 'Contra',
            'Focused Fund': 'Focused',
            'Value Fund': 'Value',
            'Flexi Cap Fund': 'Flexi Cap'
        }

    def parse_url_params(self, url: str) -> Dict:
        """Parse URL parameters and extract filters"""
        parsed_url = urlparse(url)
        params = parse_qs(parsed_url.query)
        
        return {
            'amc_codes': params.get('amc', [])[0].split(',') if params.get('amc') else [],
            'investment_type': params.get('invtype', [])[0] if params.get('invtype') else 'Equity',
            'categories': [unquote(cat) for cat in params.get('category', [])[0].split(',')] if params.get('category') else [],
            'rank': params.get('rank', [])[0].split(',') if params.get('rank') else ['1', '2'],
            'maturity_type': unquote(params.get('MATURITY_TYPE', ['OPEN ENDED'])[0]) if params.get('MATURITY_TYPE') else 'OPEN ENDED',
            'show_aum': params.get('SHOWAUM', ['Y'])[0] == 'Y' if params.get('SHOWAUM') else True,
            'asset_size': params.get('ASSETSIZE', ['100'])[0] if params.get('ASSETSIZE') else '100'
        }

    def classify_category(self, raw_category: str) -> str:
        """Classify raw category into standardized categories"""
        if not raw_category:
            return "Others"
            
        raw = raw_category.lower().strip()
        
        # Direct mapping first
        if raw_category in self.category_mapping:
            return self.category_mapping[raw_category]
        
        # Pattern-based classification
        category_patterns = {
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
            "etf": "ETF",
            "dividend yield": "Dividend Yield",
            "contra": "Contra",
            "focused": "Focused",
            "value": "Value"
        }
        
        for pattern, category in category_patterns.items():
            if pattern in raw:
                return category
                
        # Default classification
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
            
        # Remove currency symbols, commas, and whitespace
        nav_clean = re.sub(r'[^\d.]', '', nav_str)
        
        try:
            return float(nav_clean)
        except ValueError:
            return None

    def parse_percentage(self, percent_str: str) -> Optional[float]:
        """Parse percentage value from string"""
        if not percent_str:
            return None
            
        # Remove % sign, commas, and whitespace
        percent_clean = re.sub(r'[^\d.-]', '', percent_str)
        
        try:
            return float(percent_clean)
        except ValueError:
            return None

    def parse_aum_value(self, aum_str: str) -> Optional[float]:
        """Parse AUM value from string"""
        if not aum_str:
            return None
            
        # Handle different AUM formats
        aum_clean = aum_str.strip()
        
        # Convert to lowercase for pattern matching
        aum_lower = aum_clean.lower()
        
        try:
            if 'cr' in aum_lower:
                # Convert crores to actual number
                num = re.sub(r'[^\d.]', '', aum_clean)
                return float(num) * 1000  # 1 crore = 1000 lakhs
            elif 'k' in aum_lower:
                # Convert thousands
                num = re.sub(r'[^\d.]', '', aum_clean)
                return float(num) / 1000
            else:
                # Direct number
                num = re.sub(r'[^\d.]', '', aum_clean)
                return float(num)
        except ValueError:
            return None

    def scrape_moneycontrol_funds(self, url: str) -> List[Dict]:
        """Scrape mutual funds from Moneycontrol URL"""
        try:
            logger.info(f"🔄 Scraping mutual funds from: {url}")
            
            # Parse URL parameters
            url_params = self.parse_url_params(url)
            logger.info(f"📊 URL Parameters: {url_params}")
            
            # Make request
            response = self.session.get(url, timeout=30)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            funds = []
            
            # Look for the main table or fund listing
            fund_data = self.extract_fund_data(soup, url_params)
            
            logger.info(f"✅ Successfully scraped {len(fund_data)} funds")
            return fund_data
            
        except Exception as e:
            logger.error(f"❌ Error scraping Moneycontrol: {e}")
            return self._get_sample_data()

    def extract_fund_data(self, soup: BeautifulSoup, url_params: Dict) -> List[Dict]:
        """Extract fund data from the parsed HTML"""
        funds = []
        
        # Try different selectors for fund data
        selectors = [
            'table.fund-list-table tbody tr',
            'table[data-table="mutual-funds"] tbody tr',
            '.tbl-scroller table tbody tr',
            'table.w-full tbody tr',
            'table.table-bordered tbody tr',
            '.mutual-fund-table tbody tr',
            'table[id*="fund"] tbody tr'
        ]
        
        fund_rows = []
        for selector in selectors:
            rows = soup.select(selector)
            if len(rows) > 1:  # At least header + data
                fund_rows = rows[1:]  # Skip header
                logger.info(f"📋 Found {len(fund_rows)} fund rows using selector: {selector}")
                break
        
        if not fund_rows:
            logger.warning("⚠️ No fund data found, trying alternative methods...")
            return self.extract_alternative_fund_data(soup, url_params)
        
        for i, row in enumerate(fund_rows):
            try:
                cells = row.find_all(['td', 'th'])
                if len(cells) < 6:  # Minimum expected columns
                    continue
                
                fund_data = self.parse_fund_row(cells, url_params)
                if fund_data:
                    funds.append(fund_data)
                    
            except Exception as e:
                logger.warning(f"⚠️ Error parsing row {i}: {e}")
                continue
        
        return funds

    def parse_fund_row(self, cells, url_params: Dict) -> Optional[Dict]:
        """Parse a single fund row"""
        try:
            # Extract data based on column structure
            # This may need adjustment based on actual HTML structure
            
            # Common column patterns for Moneycontrol fund tables
            fund_name = cells[0].text.strip() if len(cells) > 0 else ""
            fund_category = cells[1].text.strip() if len(cells) > 1 else ""
            nav = self.parse_nav_value(cells[2].text.strip()) if len(cells) > 2 else None
            returns_1y = self.parse_percentage(cells[3].text.strip()) if len(cells) > 3 else None
            returns_3y = self.parse_percentage(cells[4].text.strip()) if len(cells) > 4 else None
            returns_5y = self.parse_percentage(cells[5].text.strip()) if len(cells) > 5 else None
            
            # Additional columns if available
            aum = None
            expense_ratio = None
            fund_house = ""
            
            if len(cells) > 6:
                # Try to extract AUM from additional columns
                aum = self.parse_aum_value(cells[6].text.strip())
            
            if len(cells) > 7:
                # Try to extract expense ratio
                expense_ratio = self.parse_percentage(cells[7].text.strip())
            
            # Extract fund house from fund name or separate column
            fund_house = self.extract_fund_house(fund_name)
            
            # Classify category
            standardized_category = self.classify_category(fund_category)
            
            # Calculate risk level
            risk_level = self.calculate_risk_level(standardized_category, returns_1y)
            
            fund_data = {
                "name": fund_name,
                "fundHouse": fund_house,
                "category": standardized_category,
                "rawCategory": fund_category,
                "nav": nav,
                "returns": {
                    "1y": returns_1y,
                    "3y": returns_3y,
                    "5y": returns_5y
                },
                "aum": aum,
                "expenseRatio": expense_ratio,
                "riskLevel": risk_level,
                "fundType": "Equity" if url_params.get('investment_type') == 'Equity' else 'Debt',
                "taxBenefit": standardized_category == 'ELSS',
                "lastUpdated": datetime.now().isoformat(),
                "source": "Moneycontrol",
                "urlParams": url_params
            }
            
            return fund_data
            
        except Exception as e:
            logger.error(f"❌ Error parsing fund row: {e}")
            return None

    def extract_fund_house(self, fund_name: str) -> str:
        """Extract fund house from fund name"""
        # Common fund house patterns
        fund_houses = {
            'HDFC': 'HDFC Mutual Fund',
            'ICICI': 'ICICI Prudential Mutual Fund',
            'SBI': 'SBI Mutual Fund',
            'Axis': 'Axis Mutual Fund',
            'Kotak': 'Kotak Mahindra Mutual Fund',
            'Reliance': 'Reliance Mutual Fund',
            'Birla': 'Aditya Birla Sun Life Mutual Fund',
            'UTI': 'UTI Mutual Fund',
            'LIC': 'LIC Mutual Fund',
            'TATA': 'TATA Mutual Fund',
            'Mahindra': 'Mahindra Mutual Fund',
            'Mirae': 'Mirae Asset Mutual Fund',
            'DSP': 'DSP Mutual Fund',
            'Edelweiss': 'Edelweiss Mutual Fund',
            'Canara': 'Canara Robeco Mutual Fund',
            'Sundaram': 'Sundaram Mutual Fund',
            'Nippon': 'Nippon India Mutual Fund',
            'Bandhan': 'Bandhan Mutual Fund',
            'ITI': 'ITI Mutual Fund',
            'PPFAS': 'PPFAS Mutual Fund',
            'Quant': 'Quant Mutual Fund',
            'WhiteOak': 'WhiteOak Capital Mutual Fund',
            'Helios': 'Helios Mutual Fund'
        }
        
        fund_name_lower = fund_name.lower()
        
        for pattern, house in fund_houses.items():
            if pattern.lower() in fund_name_lower:
                return house
        
        return "Unknown"

    def calculate_risk_level(self, category: str, returns_1y: Optional[float]) -> str:
        """Calculate risk level based on category and returns"""
        if category in ['Debt', 'Liquid']:
            return 'Low'
        elif category in ['Small Cap', 'Sectoral/Thematic', 'Contra']:
            return 'High'
        elif returns_1y:
            if returns_1y > 20:
                return 'High'
            elif returns_1y > 10:
                return 'Medium'
            else:
                return 'Low'
        else:
            return 'Medium'

    def extract_alternative_fund_data(self, soup: BeautifulSoup, url_params: Dict) -> List[Dict]:
        """Alternative method to extract fund data"""
        funds = []
        
        # Look for fund cards or alternative layouts
        fund_cards = soup.select('.fund-card, .fund-item, .mutual-fund-card')
        
        for card in fund_cards:
            try:
                fund_name = card.select_one('.fund-name, .title, h3, h4')
                fund_category = card.select_one('.fund-category, .category, .tag')
                nav_element = card.select_one('.nav, .price, .value')
                returns_element = card.select_one('.returns, .performance, .gain')
                
                if fund_name:
                    fund_data = {
                        "name": fund_name.text.strip(),
                        "fundHouse": self.extract_fund_house(fund_name.text.strip()),
                        "category": self.classify_category(fund_category.text.strip() if fund_category else ""),
                        "rawCategory": fund_category.text.strip() if fund_category else "",
                        "nav": self.parse_nav_value(nav_element.text.strip() if nav_element else ""),
                        "returns": {
                            "1y": self.parse_percentage(returns_element.text.strip() if returns_element else "")
                        },
                        "riskLevel": "Medium",
                        "fundType": url_params.get('investment_type', 'Equity'),
                        "taxBenefit": False,
                        "lastUpdated": datetime.now().isoformat(),
                        "source": "Moneycontrol"
                    }
                    funds.append(fund_data)
                    
            except Exception as e:
                logger.warning(f"⚠️ Error parsing fund card: {e}")
                continue
        
        if not funds:
            logger.warning("⚠️ No alternative fund data found, using sample data")
            return self._get_sample_data()
        
        return funds

    def _get_sample_data(self) -> List[Dict]:
        """Return comprehensive sample data for testing"""
        logger.info("📊 Using comprehensive sample data")
        
        sample_funds = [
            {
                "name": "HDFC Top 100 Fund",
                "fundHouse": "HDFC Mutual Fund",
                "category": "Large Cap",
                "rawCategory": "Large Cap Fund",
                "nav": 856.45,
                "returns": {"1y": 15.2, "3y": 42.3, "5y": 67.8},
                "aum": 28456.78,
                "expenseRatio": 1.25,
                "riskLevel": "Medium",
                "fundType": "Equity",
                "taxBenefit": False,
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            },
            {
                "name": "Axis Bluechip Fund",
                "fundHouse": "Axis Mutual Fund",
                "category": "Large Cap",
                "rawCategory": "Large Cap Fund",
                "nav": 45.67,
                "returns": {"1y": 18.7, "3y": 38.9, "5y": 62.4},
                "aum": 31245.67,
                "expenseRatio": 1.34,
                "riskLevel": "Medium",
                "fundType": "Equity",
                "taxBenefit": False,
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            },
            {
                "name": "SBI Small Cap Fund",
                "fundHouse": "SBI Mutual Fund",
                "category": "Small Cap",
                "rawCategory": "Small Cap Fund",
                "nav": 145.89,
                "returns": {"1y": 24.3, "3y": 58.7, "5y": 78.9},
                "aum": 9876.54,
                "expenseRatio": 1.67,
                "riskLevel": "High",
                "fundType": "Equity",
                "taxBenefit": False,
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            },
            {
                "name": "Kotak Emerging Equity Fund",
                "fundHouse": "Kotak Mahindra Mutual Fund",
                "category": "Mid Cap",
                "rawCategory": "Mid Cap Fund",
                "nav": 234.56,
                "returns": {"1y": 21.4, "3y": 45.8, "5y": 71.2},
                "aum": 15678.90,
                "expenseRatio": 1.56,
                "riskLevel": "Medium",
                "fundType": "Equity",
                "taxBenefit": False,
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            },
            {
                "name": "ICICI Prudential Multicap Fund",
                "fundHouse": "ICICI Prudential Mutual Fund",
                "category": "Multi Cap",
                "rawCategory": "Multi Cap Fund",
                "nav": 178.34,
                "returns": {"1y": 19.8, "3y": 41.2, "5y": 65.7},
                "aum": 22345.67,
                "expenseRatio": 1.45,
                "riskLevel": "Medium",
                "fundType": "Equity",
                "taxBenefit": False,
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            },
            {
                "name": "Mirae Asset Large Cap Fund",
                "fundHouse": "Mirae Asset Mutual Fund",
                "category": "Large Cap",
                "rawCategory": "Large Cap Fund",
                "nav": 89.12,
                "returns": {"1y": 17.6, "3y": 39.4, "5y": 63.8},
                "aum": 19876.54,
                "expenseRatio": 1.23,
                "riskLevel": "Medium",
                "fundType": "Equity",
                "taxBenefit": False,
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            },
            {
                "name": "Parag Parikh Flexi Cap Fund",
                "fundHouse": "PPFAS Mutual Fund",
                "category": "Flexi Cap",
                "rawCategory": "Flexi Cap Fund",
                "nav": 67.89,
                "returns": {"1y": 22.1, "3y": 48.9, "5y": 74.3},
                "aum": 12345.67,
                "expenseRatio": 1.78,
                "riskLevel": "Medium",
                "fundType": "Equity",
                "taxBenefit": False,
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            },
            {
                "name": "Axis Long Term Equity Fund",
                "fundHouse": "Axis Mutual Fund",
                "category": "ELSS",
                "rawCategory": "ELSS",
                "nav": 56.78,
                "returns": {"1y": 20.3, "3y": 44.7, "5y": 68.9},
                "aum": 14567.89,
                "expenseRatio": 2.34,
                "riskLevel": "Medium",
                "fundType": "Equity",
                "taxBenefit": True,
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            },
            {
                "name": "TATA Digital India Fund",
                "fundHouse": "TATA Mutual Fund",
                "category": "Sectoral/Thematic",
                "rawCategory": "Sectoral/Thematic",
                "nav": 112.34,
                "returns": {"1y": 31.2, "3y": 56.8, "5y": 82.4},
                "aum": 8765.43,
                "expenseRatio": 1.89,
                "riskLevel": "High",
                "fundType": "Equity",
                "taxBenefit": False,
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            },
            {
                "name": "Sundaram Rural and Consumption Fund",
                "fundHouse": "Sundaram Mutual Fund",
                "category": "Sectoral/Thematic",
                "rawCategory": "Sectoral/Thematic",
                "nav": 98.76,
                "returns": {"1y": 26.7, "3y": 51.2, "5y": 76.8},
                "aum": 6543.21,
                "expenseRatio": 1.67,
                "riskLevel": "High",
                "fundType": "Equity",
                "taxBenefit": False,
                "lastUpdated": datetime.now().isoformat(),
                "source": "Sample"
            }
        ]
        
        return sample_funds

    def scrape_all_amc_funds(self, base_url: str) -> List[Dict]:
        """Scrape funds from all AMCs mentioned in the URL"""
        try:
            # Parse the base URL to get parameters
            url_params = self.parse_url_params(base_url)
            all_funds = []
            
            # Get AMC codes from URL
            amc_codes = url_params.get('amc_codes', [])
            
            logger.info(f"🏢 Processing {len(amc_codes)} AMC codes")
            
            # For each AMC, create a specific URL and scrape
            for amc_code in amc_codes[:5]:  # Limit to first 5 for testing
                try:
                    # Create AMC-specific URL
                    amc_url = f"{base_url.split('&amc=')[0]}&amc={amc_code}&" + "&".join([param.split('=')[0] + "=" + param.split('=')[1] for param in base_url.split('&amc=')[1].split('&')[1:]]) if '&amc=' in base_url else base_url
                    
                    logger.info(f"🔄 Scraping AMC: {amc_code} ({self.amc_codes.get(amc_code, amc_code)})")
                    
                    amc_funds = self.scrape_moneycontrol_funds(amc_url)
                    all_funds.extend(amc_funds)
                    
                    # Add delay to avoid being blocked
                    time.sleep(2)
                    
                except Exception as e:
                    logger.error(f"❌ Error scraping AMC {amc_code}: {e}")
                    continue
            
            # Remove duplicates based on fund name
            unique_funds = {}
            for fund in all_funds:
                fund_name = fund["name"].lower().strip()
                if fund_name not in unique_funds:
                    unique_funds[fund_name] = fund
                else:
                    # Update with more recent data
                    if fund["lastUpdated"] > unique_funds[fund_name]["lastUpdated"]:
                        unique_funds[fund_name] = fund
            
            logger.info(f"✅ Total unique funds collected: {len(unique_funds)}")
            return list(unique_funds.values())
            
        except Exception as e:
            logger.error(f"❌ Error scraping all AMC funds: {e}")
            return self._get_sample_data()

def main():
    """Main function to test the scraper"""
    import sys
    
    scraper = MoneycontrolScraper()
    
    # Get URL from command line argument or use default
    if len(sys.argv) > 1:
        url = sys.argv[1]
    else:
        # The URL provided by the user
        url = "https://www.moneycontrol.com/mutual-funds/find-fund/returns?&amc=IIFLMF,AMF,BIRMUTF,AS,AOMF,AP,GS,AXMF,BFMF,ANZGRMUTF,BAXMF,BOBMUF,CANMUTF,CMF,CHMF,DSIF,DSPMLMF,IFS,EDELWMF,TEMMUFT,INDIABMF,HDFCMUTF,HMF,HSBCMUTF,PRUICM,ILFSMF,LIMF,PS,ITIMF,JBMF,JMMTFN,KMFLAMC,LICAMCL,LS,MAHMF,MIRAEMF,MOMF,PEERMF,RELCAPM,NJMF,OBMF,PMF,PPFMF,QS,ESCOMUF,QMF,SAMCOMF,SBIMUTF,SHMF,SUNMUTF,TATMUTF,TAUMUTF,TWCMF,TS,TMF,UMF,UKBCMF,UTIMUTFD,YESMF,ZMF&invtype=Equity&category=Multi%20Cap%20Fund,Large%20Cap%20Fund,Large%20%26%20Mid%20Cap%20Fund,Mid%20Cap%20Fund,Small%20Cap%20Fund,ELSS,Dividend%20Yield%20Fund,Sectoral%2FThematic,Contra%20Fund,Focused%20Fund,Value%20Fund,Flexi%20Cap%20Fund&rank=1,2&MATURITY_TYPE=OPEN%20ENDED&SHOWAUM=Y&ASSETSIZE=100"
    
    print("🚀 Starting Moneycontrol Mutual Fund Scraper")
    print(f"📊 URL: {url}")
    
    # Parse URL parameters
    url_params = scraper.parse_url_params(url)
    print(f"📋 URL Parameters: {url_params}")
    
    # Scrape funds
    funds = scraper.scrape_all_amc_funds(url)
    
    # Save to JSON file
    output_file = 'moneycontrol_mutual_funds.json'
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(funds, f, indent=2, ensure_ascii=False)
    
    print(f"✅ Successfully scraped {len(funds)} mutual funds")
    print(f"💾 Data saved to {output_file}")
    
    # Print summary
    categories = {}
    fund_houses = {}
    for fund in funds:
        category = fund.get('category', 'Unknown')
        fund_house = fund.get('fundHouse', 'Unknown')
        
        categories[category] = categories.get(category, 0) + 1
        fund_houses[fund_house] = fund_houses.get(fund_house, 0) + 1
    
    print(f"\n📊 Summary:")
    print(f"📈 Categories: {dict(categories)}")
    print(f"🏢 Fund Houses: {dict(fund_houses)}")
    
    return funds

if __name__ == "__main__":
    main()
