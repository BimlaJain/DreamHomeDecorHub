
const links = [
    { label: "A Closer Look", href: "#preview" },
    { label: "What's Included", href: "#contents" },
    { label: "Product Details", href: "#details" },
    { label: "Get Yours", href: "#purchase" },
];

export default function ProductNavigation() {
    return (
        <nav className="bg-[#29251F] text-white px-4 py-6">
            <div className="max-w-5xl mx-auto flex flex-wrap justify-center gap-x-10 gap-y-4">
                {links.map((link) => (
                    <a
                        key={link.label}
                        href={link.href}
                        className="text-[10px] uppercase tracking-[0.2em] text-[#E6DED3] hover:text-white transition"
                    >
                        {link.label}
                    </a>
                ))}
            </div>
        </nav>
    );
}
