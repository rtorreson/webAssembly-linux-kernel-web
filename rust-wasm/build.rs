// Build script for compiling and linking C/C++ extensions
// Uncomment and modify as needed

fn main() {
    // Example: Compile C extension
    // cc::Build::new()
    //     .file("extensions/checksum.c")
    //     .compile("checksum");
    
    println!("cargo:rerun-if-changed=extensions/checksum.c");
}
