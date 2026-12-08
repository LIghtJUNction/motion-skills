(module
  (import "env" "print"
    (func $print (param i32 i32)))
  (memory (export "memory") 1)
  (data (i32.const 0) "print\0a")
  (func (export "main")
    i32.const 0
    i32.const 6
    call $print))
