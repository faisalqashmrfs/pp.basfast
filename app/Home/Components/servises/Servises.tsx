import Link from 'next/link'
import './Servises.css'

interface Servises {
    id: number,
    name: string,
    image: string,
    link: string,
    disabled?: boolean,
}

export default function Servises() {

    const Servises : Servises[] = [
        {
            id: 1,
            name: "تحويل",
            image: "/transfer.svg",
            link: "/transfer/step1",
        },
        {
            id: 2,
            name: "دفع فاتورة",
            image: "/paid.svg",
            link: "/Billpayment",
            disabled: true,
        },
        {
            id: 3,
            name: "استقبال رصيد",
            image: "/isteqpal.svg",
            link: "/QRCODE",
        },
        {
            id: 4,
            name: "مراكزنا و وكلائنا",
            image: "/centerss.svg",
            link: "/AddBalance",
        }
    ]
    
    return (
        <div className='acounts-section'>
            <h2>الخدمات</h2>
            <div className='scroll-controler-servise'>
                <div className='sevis-boxs'>
                    <div className='sevis-boxs'>
                        {
                            Servises.reverse().map((item , index) => (
                                item.disabled ? (
                                    <div className='acounts-box disabled' key={index}>
                                        <img src={item.image} alt="" style={{width : "50px"}}/>
                                        <h3>{item.name}</h3>
                                        <span className="coming-soon">قريباً</span>
                                    </div>
                                ) : (
                                    <Link className='acounts-box' key={index} href={item.link}>
                                        <img src={item.image} alt="" style={{width : "50px"}}/>
                                        <h3>{item.name}</h3>
                                    </Link>
                                )
                            ))
                        }
                    </div>
                </div>
            </div>
        </div>
    )
}