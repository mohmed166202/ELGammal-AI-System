from sqlalchemy import Column, String, Text, Integer
from ..database.connection import Base

class Product(Base):
    __tablename__ = "inventory_sample"
    
    Name = Column(String(255), primary_key=True, nullable=False, index=True)
    Description = Column(Text)
    Place = Column(String(100))
    Image_URL = Column(String(500))
    DataSheet_URL = Column(String(500))
    Shop_4_Qty = Column(Integer, default=0)
    Store_1_Qty = Column(Integer, default=0)
    Total_Qty = Column(Integer, default=0)
    Current_QTY_Price = Column(Integer, default=0)
    Current_User_Price = Column(Integer, default=0)
    Category = Column(String(100))
    Status = Column(String(20), default="Active")